import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  User, 
  Briefcase, 
  Plus, 
  Trash2, 
  Upload, 
  Save, 
  Loader2, 
  CheckCircle, 
  MapPin, 
  Globe, 
  Calendar, 
  Clock 
} from 'lucide-react';

export default function ProfileSettings() {
  const { token, user } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState([]);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProficiency, setNewSkillProficiency] = useState('intermediate');
  const [hourlyRate, setHourlyRate] = useState(0);

  // Client fields
  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');
  const [location, setLocation] = useState('');

  // Status alerts
  const [successMessage, setSuccessMessage] = useState('');
  const [uploading, setUploading] = useState(false);

  // Fetch Profile data via React Query
  const { data, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await fetch('/api/profile', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      let result;
      try {
        result = await response.json();
      } catch (parseErr) {
        throw new Error('Connection error. Server is down.');
      }
      if (!response.ok) throw new Error(result?.message || 'Failed to fetch profile');
      return result.profile;
    },
    enabled: !!token,
  });

  // Populate state when data loads
  useEffect(() => {
    if (data) {
      if (user.role === 'freelancer') {
        setTitle(data.title || '');
        setBio(data.bio || '');
        setSkills(data.skills || []);
        setHourlyRate(data.hourlyRate || 0);
      } else if (user.role === 'client') {
        setCompanyName(data.companyName || '');
        setWebsite(data.website || '');
        setBio(data.bio || '');
        setLocation(data.location || '');
      }
    }
  }, [data, user]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (updatedData) => {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedData),
      });
      let result;
      try {
        result = await response.json();
      } catch (parseErr) {
        throw new Error('Connection error. Server is down.');
      }
      if (!response.ok) throw new Error(result?.message || 'Failed to update profile');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setSuccessMessage('Profile saved successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    },
  });

  const handleSave = (e) => {
    e.preventDefault();
    if (user.role === 'freelancer') {
      updateMutation.mutate({
        title,
        bio,
        skills,
        hourlyRate,
      });
    } else {
      updateMutation.mutate({
        companyName,
        website,
        bio,
        location,
      });
    }
  };

  const handleAddSkill = () => {
    if (!newSkillName.trim()) return;
    setSkills([...skills, { name: newSkillName.trim(), proficiency: newSkillProficiency }]);
    setNewSkillName('');
  };

  const handleRemoveSkill = (index) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/profile/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      let result;
      try {
        result = await response.json();
      } catch (parseErr) {
        throw new Error('Connection error. Server is down.');
      }
      if (!response.ok) throw new Error(result?.message || 'Upload failed');

      alert(`File uploaded successfully! Mock URL: ${result.url}`);
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 bg-slate-950 flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-950 p-6 md:p-8 max-w-4xl mx-auto w-full text-slate-150">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Profile Settings</h2>
          <p className="text-xs text-slate-450 mt-1">Configure your public SkillSphere identity</p>
        </div>
        
        {successMessage && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-lg">
            <CheckCircle className="h-4 w-4" />
            {successMessage}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {user.role === 'freelancer' ? (
          /* FREELANCER SETTINGS */
          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 border-b border-slate-850 pb-2">Professional Headline</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Professional Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Senior Full Stack Developer"
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Hourly Rate ($)</label>
                  <input
                    type="number"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(parseInt(e.target.value) || 0)}
                    placeholder="50"
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Professional Bio</label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell clients about your expertise, hyperlocal availability, and history..."
                  className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm resize-none"
                />
              </div>
            </div>

            {/* Skills manager */}
            <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 border-b border-slate-850 pb-2">Skills & Certifications</h3>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="e.g. React.js"
                  className="flex-1 px-4 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                />
                <select
                  value={newSkillProficiency}
                  onChange={(e) => setNewSkillProficiency(e.target.value)}
                  className="px-3 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none text-sm text-slate-350"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="expert">Expert</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-4 bg-violet-600 hover:bg-violet-750 text-white rounded-lg flex items-center justify-center transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {/* Skills badges grid */}
              <div className="flex flex-wrap gap-2 pt-2">
                {skills.map((skill, index) => (
                  <div 
                    key={index}
                    className="flex items-center gap-1.5 px-3 py-1 bg-slate-950 border border-slate-800 rounded-full text-xs text-slate-300"
                  >
                    <span>{skill.name}</span>
                    <span className="text-[10px] text-violet-400 font-bold uppercase">({skill.proficiency})</span>
                    <button 
                      type="button" 
                      onClick={() => handleRemoveSkill(index)}
                      className="text-slate-500 hover:text-rose-450 transition-colors ml-1"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Resume upload */}
            <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 border-b border-slate-850 pb-2">Documents</h3>
              <div className="flex items-center gap-4">
                <label className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-950 border border-slate-800 hover:bg-slate-900 border-dashed rounded-lg cursor-pointer transition-colors text-sm font-semibold text-slate-300 flex-1">
                  <Upload className="h-4 w-4 text-violet-400" />
                  <span>{uploading ? 'Uploading...' : 'Upload PDF Resume'}</span>
                  <input type="file" onChange={handleFileUpload} accept="application/pdf" className="hidden" />
                </label>
              </div>
            </div>
          </div>
        ) : (
          /* CLIENT SETTINGS */
          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 border-b border-slate-850 pb-2">Company Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-semibold text-slate-400">Company Name / Individual</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme Corporation"
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. New York, USA"
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Website URL</label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Company / Bio Description</label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Describe your company or project types..."
                  className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Action button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="flex items-center gap-2 px-6 py-3 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 disabled:opacity-50 transition-all duration-300"
          >
            {updateMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Save Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
}
