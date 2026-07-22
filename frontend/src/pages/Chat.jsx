import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import io from 'socket.io-client';
import { Link } from 'react-router-dom';
import MilestonePayments from '../components/MilestonePayments.jsx';
import { 
  Send, 
  Paperclip, 
  User, 
  Clock, 
  Check, 
  CheckCheck,
  MessageSquare,
  Smile,
  Loader2,
  Briefcase
} from 'lucide-react';

export default function Chat() {
  const { token, user } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();

  const [activeChat, setActiveChat] = useState(null); // other user object
  const [messages, setMessages] = useState([]);
  const [typedMessage, setTypedMessage] = useState('');
  const [projectDetails, setProjectDetails] = useState(null);
  
  // Real-time states
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [uploading, setUploading] = useState(false);

  const socketRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // 1. Fetch Conversations Inbox
  const { data: conversations, isLoading: isInboxLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const response = await fetch('/api/messages/conversations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch conversations');
      const result = await response.json();
      return result.conversations;
    },
    enabled: !!token,
  });

  // 2. Fetch Messages between current user and activeChat
  const fetchMessagesQuery = useQuery({
    queryKey: ['messages', activeChat?.user?._id, activeChat?.gig?._id],
    queryFn: async () => {
      const gigParam = activeChat?.gig ? `?gigId=${activeChat.gig._id}` : '';
      const response = await fetch(`/api/messages/${activeChat.user._id}${gigParam}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch message history');
      const result = await response.json();
      setMessages(result.messages);
      setProjectDetails(result.projectDetails);
      return result;
    },
    enabled: !!token && !!activeChat,
  });

  // 3. Socket.IO Connection Setup
  useEffect(() => {
    if (!token || !user) return;

    // Connect to backend port 5000 (proxied via Vite server)
    socketRef.current = io('/', {
      path: '/socket.io', // standard path
      withCredentials: true,
    });

    socketRef.current.on('connect', () => {
      // Join chat room
      socketRef.current.emit('join_chat', user._id);
    });

    // Listen for incoming messages
    socketRef.current.on('receive_message', (msg) => {
      // If message is from current active chat, append it
      if (activeChat && msg.sender === activeChat.user._id && msg.gig === activeChat.gig?._id) {
        setMessages((prev) => [...prev, msg]);
        
        // Notify backend messages have been read
        const gigParam = activeChat.gig ? `?gigId=${activeChat.gig._id}` : '';
        fetch(`/api/messages/${activeChat.user._id}${gigParam}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(err => console.error(err));
      }
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    });

    // Listen for incoming notifications
    socketRef.current.on('new_notification', (notification) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    // Listen for typing indicator
    socketRef.current.on('user_typing', ({ senderId, gigId, isTyping }) => {
      if (activeChat && senderId === activeChat.user._id && gigId === activeChat.gig?._id) {
        setOtherUserTyping(isTyping);
      }
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [token, user, activeChat, queryClient]);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, otherUserTyping]);

  // Handle typing triggers
  const handleTyping = (e) => {
    setTypedMessage(e.target.value);
    if (!socketRef.current || !activeChat) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.emit('typing', {
        senderId: user._id,
        receiverId: activeChat.user._id,
        gigId: activeChat.gig?._id,
        isTyping: true,
      });
    }

    // Debounce typing status clear
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketRef.current.emit('typing', {
        senderId: user._id,
        receiverId: activeChat.user._id,
        gigId: activeChat.gig?._id,
        isTyping: false,
      });
    }, 2000);
  };

  // Submit message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!typedMessage.trim() || !activeChat) return;

    const messageText = typedMessage.trim();
    setTypedMessage('');

    // Clear typing indicator instantly
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    socketRef.current.emit('typing', {
      senderId: user._id,
      receiverId: activeChat.user._id,
      gigId: activeChat.gig?._id,
      isTyping: false,
    });

    // Optimistically add to UI list
    const tempMessage = {
      _id: Date.now().toString(),
      sender: { _id: user._id },
      receiver: { _id: activeChat.user._id },
      message: messageText,
      createdAt: new Date(),
    };
    setMessages((prev) => [...prev, tempMessage]);

    try {
      // Save message in Database
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          receiverId: activeChat.user._id,
          message: messageText,
          gigId: activeChat.gig?._id,
        }),
      });

      if (!response.ok) throw new Error('Message save failed');

      // Emit real-time message via socket
      socketRef.current.emit('send_message', {
        senderId: user._id,
        receiverId: activeChat.user._id,
        message: messageText,
        gigId: activeChat.gig?._id,
      });

      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !activeChat) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('receiverId', activeChat.user._id);
    if (activeChat.gig?._id) formData.append('gigId', activeChat.gig._id);

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'File upload failed');

      // Optimistic file message add to UI
      const tempMessage = {
        _id: result.message?._id || Date.now().toString(),
        sender: { _id: user._id },
        receiver: { _id: activeChat.user._id },
        fileUrl: result.message?.fileUrl, // Using the url returned by the backend
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, tempMessage]);

      // Emit real-time message via socket
      socketRef.current.emit('send_message', {
        senderId: user._id,
        receiverId: activeChat.user._id,
        fileUrl: result.message?.fileUrl,
        gigId: activeChat.gig?._id,
      });

      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-950 h-[calc(100vh-73px)] flex overflow-hidden text-slate-150 font-sans">
      {/* Sidebar - Inbox conversations list */}
      <div className="w-full md:w-80 border-r border-slate-900 bg-slate-950/40 flex flex-col">
        <div className="p-4 border-b border-slate-900 flex items-center justify-between">
          <h2 className="font-extrabold text-lg text-white">Inbox Chat</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isInboxLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 text-violet-500 animate-spin" />
            </div>
          ) : !conversations || conversations.length === 0 ? (
            <div className="text-center p-8 text-slate-500 text-xs flex flex-col items-center gap-2">
              <MessageSquare className="h-8 w-8 text-slate-700" />
              <span>No conversations yet. Start a chat by bidding on gigs or editing profile settings.</span>
            </div>
          ) : (
            conversations.map((c) => {
              const uniqueKey = c.gig ? `${c.user?._id}_${c.gig._id}` : c.user?._id;
              const isActive = activeChat?.user?._id === c.user?._id && activeChat?.gig?._id === c.gig?._id;
              return (
                <button
                  key={uniqueKey}
                  onClick={() => { setActiveChat(c); setMessages([]); }}
                  className={`w-full p-3 rounded-xl flex items-center gap-3 border text-left transition-all ${
                    isActive
                      ? 'bg-violet-600/10 border-violet-500 text-violet-400'
                      : 'bg-transparent border-transparent hover:bg-slate-900/40 text-slate-350 hover:text-slate-200'
                  }`}
                >
                <div className="h-10 w-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center relative shrink-0">
                  <User className="h-4 w-4 text-slate-500" />
                  {!c.isRead && (
                    <span className="absolute top-0 right-0 h-2.5 w-2.5 rounded-full bg-violet-500 ring-2 ring-slate-950" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold truncate text-white">{c.user?.name}</p>
                    <span className="text-[9px] text-slate-500">
                      {new Date(c.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {c.gig && (
                    <p className="text-[9px] text-violet-400/90 truncate font-semibold mt-0.5">Project: {c.gig.title}</p>
                  )}
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">{c.lastMessage}</p>
                </div>
              </button>
            );
          })
          )}
        </div>
      </div>

      {/* Main Panel - Active Chat Screen */}
      <div className="flex-grow flex bg-slate-950/65 overflow-hidden">
        {activeChat ? (
          <>
            <div className="flex-grow flex flex-col min-w-0 h-full border-r border-slate-900/60">
            {/* Header info */}
            <div className="px-6 py-4 border-b border-slate-900 flex items-center justify-between bg-slate-900/30 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
                  <User className="h-4 w-4 text-slate-400" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-white leading-none">{activeChat.user.name}</h3>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">{activeChat.user.email}</span>
                </div>
              </div>
            </div>

            {projectDetails && (
              <div className="px-6 py-3 bg-violet-650/5 border-b border-slate-900 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-violet-500/10 border border-violet-500/20 text-violet-400 rounded-lg shrink-0">
                    <Briefcase className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="font-bold text-white text-xs">Project Context: {projectDetails.gig?.title}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Hired Freelancer: <strong className="text-violet-400">{projectDetails.proposal?.freelancer?.name}</strong> | 
                      Accepted Bid Amount: <strong className="text-emerald-450 font-bold">${projectDetails.proposal?.bidAmount}</strong>
                    </p>
                  </div>
                </div>
                <Link 
                  to={`/gigs/${projectDetails.gig?._id}`}
                  className="px-3 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-lg text-[9px] font-bold tracking-wider uppercase transition-colors shrink-0"
                >
                  View Gig
                </Link>
              </div>
            )}

            {/* Messages Scroll Area */}
            <div ref={messagesContainerRef} className="flex-grow overflow-y-auto p-6 space-y-4">
              {fetchMessagesQuery.isLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="h-6 w-6 text-violet-500 animate-spin" />
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = (m.sender?._id || m.sender) === user._id;
                  return (
                    <div 
                      key={m._id}
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-xs md:max-w-md rounded-2xl p-3.5 space-y-1.5 shadow-md border text-sm ${
                        isMe
                          ? 'bg-violet-600 border-violet-500 text-white rounded-br-none'
                          : 'bg-slate-900 border-slate-850 text-slate-200 rounded-bl-none'
                      }`}>
                        {m.fileUrl ? (
                          m.fileUrl.match(/\.(jpeg|jpg|gif|png)$/i) != null ? (
                            <img src={m.fileUrl} alt="attachment" className="rounded-lg max-h-48 object-cover border border-slate-800" />
                          ) : (
                            <a 
                              href={m.fileUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className={`flex items-center gap-2 p-3 rounded-lg border ${isMe ? 'bg-violet-750/30 border-violet-500/30 hover:bg-violet-750/50' : 'bg-slate-900 border-slate-800 hover:bg-slate-800'} transition-colors text-sm`}
                            >
                              <Paperclip className="h-4 w-4 shrink-0" />
                              <span className="truncate max-w-[150px] underline underline-offset-2">View Document</span>
                            </a>
                          )
                        ) : (
                          <p className="leading-relaxed">{m.message}</p>
                        )}
                        <div className="flex items-center gap-1 justify-end">
                          <span className={`text-[9px] ${isMe ? 'text-violet-200' : 'text-slate-500'}`}>
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {isMe && (
                            m.isRead ? (
                              <CheckCheck className="h-3 w-3 text-emerald-350" />
                            ) : (
                              <Check className="h-3 w-3 text-violet-300" />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Other user typing status */}
              {otherUserTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl px-4 py-2 text-xs text-slate-500 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce delay-100" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce delay-200" />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Input Bar */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-900 bg-slate-950 flex items-center gap-3">
              <label className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer text-slate-400 hover:text-white transition-colors relative shrink-0">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
                ) : (
                  <Paperclip className="h-4 w-4" />
                )}
                <input type="file" onChange={handleFileUpload} className="hidden" />
              </label>

              <input
                type="text"
                value={typedMessage}
                onChange={handleTyping}
                placeholder="Type message here..."
                className="flex-grow px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-violet-500 text-xs text-white"
              />

              <button
                type="submit"
                className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-750 text-white shadow-md shadow-violet-500/10 transition-colors shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            </div>

            {projectDetails && (
              <div className="w-80 border-l border-slate-900 bg-slate-950/40 p-4 overflow-y-auto hidden xl:flex flex-col gap-6 shrink-0 h-full">
                <div>
                  <h4 className="font-extrabold text-[10px] text-slate-450 uppercase tracking-widest mb-3 border-b border-slate-855 pb-2">
                    Project Info
                  </h4>
                  <div className="space-y-2.5 text-xs">
                    <p className="font-bold text-white leading-tight">{projectDetails.gig?.title}</p>
                    <p className="text-slate-400 leading-relaxed text-[11px] line-clamp-5">
                      {projectDetails.gig?.description}
                    </p>
                    <div className="space-y-1 text-[10px] text-slate-500 pt-1 border-t border-slate-900/40">
                      <p>Client: <strong className="text-slate-350">{projectDetails.gig?.client?.name}</strong></p>
                      <p>Freelancer: <strong className="text-slate-350">{projectDetails.proposal?.freelancer?.name}</strong></p>
                      <p className="text-emerald-450 font-bold mt-1">Accepted Bid: ${projectDetails.proposal?.bidAmount}</p>
                    </div>
                  </div>
                </div>

                <MilestonePayments 
                  gig={projectDetails.gig} 
                  proposals={[projectDetails.proposal]} 
                  token={token} 
                  user={user} 
                />
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500 text-xs">
            <MessageSquare className="h-10 w-10 text-slate-700" />
            <span>Select a conversation from the left to start chatting.</span>
          </div>
        )}
      </div>
    </div>
  );
}
