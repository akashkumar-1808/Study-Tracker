import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, Search, Filter, Pencil, Trash2, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';
import { Checkbox } from '../components/ui/checkbox';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HabitsTable = () => {
  const [habits, setHabits] = useState([]);
  const [filteredHabits, setFilteredHabits] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    type: 'Habit',
    subject: '',
    frequency: 'Daily',
    status: 'Not Started',
    progress: 0,
    notes: '',
  });

  const fetchHabits = async () => {
    try {
      const response = await axios.get(`${API}/habits`);
      setHabits(response.data);
      setFilteredHabits(response.data);
    } catch (error) {
      toast.error('Failed to fetch habits');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHabits();
  }, []);

  useEffect(() => {
    let filtered = habits;

    if (searchQuery) {
      filtered = filtered.filter((h) =>
        h.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterType !== 'all') {
      filtered = filtered.filter((h) => h.type === filterType);
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter((h) => h.status === filterStatus);
    }

    setFilteredHabits(filtered);
  }, [searchQuery, filterType, filterStatus, habits]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/habits`, formData);
      toast.success('Habit created successfully!');
      setIsCreateOpen(false);
      resetForm();
      fetchHabits();
    } catch (error) {
      toast.error('Failed to create habit');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API}/habits/${selectedHabit.id}`, formData);
      toast.success('Habit updated successfully!');
      setIsDetailOpen(false);
      resetForm();
      fetchHabits();
    } catch (error) {
      toast.error('Failed to update habit');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this habit?')) {
      try {
        await axios.delete(`${API}/habits/${id}`);
        toast.success('Habit deleted successfully!');
        fetchHabits();
      } catch (error) {
        toast.error('Failed to delete habit');
      }
    }
  };

  const handleCheckin = async (habitId, currentlyCompleted) => {
    try {
      await axios.post(`${API}/habits/${habitId}/checkin`, { completed: !currentlyCompleted });
      toast.success('Check-in updated!');
      fetchHabits();
    } catch (error) {
      toast.error('Failed to update check-in');
    }
  };

  const openDetailModal = (habit) => {
    setSelectedHabit(habit);
    setFormData({
      title: habit.title,
      type: habit.type,
      subject: habit.subject || '',
      frequency: habit.frequency,
      status: habit.status,
      progress: habit.progress,
      notes: habit.notes || '',
    });
    setIsDetailOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      type: 'Habit',
      subject: '',
      frequency: 'Daily',
      status: 'Not Started',
      progress: 0,
      notes: '',
    });
    setSelectedHabit(null);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed':
        return 'bg-green-100 text-green-800';
      case 'In Progress':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-zinc-100 text-zinc-800';
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-mono text-4xl font-bold tracking-tight text-zinc-900">Habits Database</h1>
            <p className="font-sans text-base text-zinc-600 mt-2">Track and manage all your habits</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button
                data-testid="create-habit-button"
                className="bg-zinc-900 text-white hover:bg-zinc-800 rounded-md px-4 py-2 font-medium transition-all active:scale-95"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Habit
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="font-mono text-2xl font-semibold tracking-tight text-zinc-800">
                  Create New Habit
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Title</Label>
                  <Input
                    data-testid="habit-title-input"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    placeholder="e.g., Morning Exercise"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Type</Label>
                    <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                      <SelectTrigger data-testid="habit-type-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="z-[100]" data-testid="habit-type-options">
                        <SelectItem value="Habit" data-testid="type-option-habit">Habit</SelectItem>
                        <SelectItem value="Study Task" data-testid="type-option-study">Study Task</SelectItem>
                        <SelectItem value="Goal" data-testid="type-option-goal">Goal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Frequency</Label>
                    <Select value={formData.frequency} onValueChange={(value) => setFormData({ ...formData, frequency: value })}>
                      <SelectTrigger data-testid="habit-frequency-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="z-[100]" data-testid="habit-frequency-options">
                        <SelectItem value="Daily" data-testid="frequency-option-daily">Daily</SelectItem>
                        <SelectItem value="Weekly" data-testid="frequency-option-weekly">Weekly</SelectItem>
                        <SelectItem value="Custom" data-testid="frequency-option-custom">Custom</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Subject/Category</Label>
                  <Input
                    data-testid="habit-subject-input"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="e.g., Health, Math, Personal Development"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Notes</Label>
                  <Textarea
                    data-testid="habit-notes-input"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Add any notes or details..."
                    rows={3}
                  />
                </div>
                <Button type="submit" data-testid="create-habit-submit" className="w-full bg-zinc-900 text-white hover:bg-zinc-800">
                  Create Habit
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <Input
              data-testid="search-habits-input"
              placeholder="Search habits..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-full sm:w-40" data-testid="filter-type-select">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Habit">Habit</SelectItem>
              <SelectItem value="Study Task">Study Task</SelectItem>
              <SelectItem value="Goal">Goal</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full sm:w-40" data-testid="filter-status-select">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Not Started">Not Started</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="relative w-full overflow-auto rounded-md border border-zinc-200">
          <table className="w-full text-sm" data-testid="habits-table">
            <thead className="bg-zinc-50 text-zinc-500 font-mono text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 text-left w-12"></th>
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Subject</th>
                <th className="px-4 py-3 text-left">Frequency</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Progress</th>
                <th className="px-4 py-3 text-left">Streak</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-zinc-500">
                    Loading...
                  </td>
                </tr>
              ) : filteredHabits.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <img
                        src="https://images.unsplash.com/photo-1761888856976-c4bc8303f65f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzh8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMHNoYXBlcyUyMHNvZnQlMjBjb2xvcnMlMjBtaW5pbWFsaXN0fGVufDB8fHx8MTc2ODQ4MzA0MXww&ixlib=rb-4.1.0&q=85"
                        alt="No habits"
                        className="w-32 h-32 object-cover rounded-lg mb-4 opacity-50"
                      />
                      <p className="font-sans text-sm text-zinc-500">No habits found. Create your first one!</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredHabits.map((habit) => (
                  <tr
                    key={habit.id}
                    className="border-b border-zinc-100 hover:bg-zinc-50/50 transition-colors"
                    data-testid={`habit-row-${habit.id}`}
                  >
                    <td className="px-4 py-3">
                      <Checkbox
                        data-testid={`habit-checkbox-${habit.id}`}
                        onCheckedChange={() => handleCheckin(habit.id, false)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => openDetailModal(habit)}
                        className="font-sans text-sm font-medium text-zinc-900 hover:text-zinc-600 text-left"
                        data-testid={`habit-title-${habit.id}`}
                      >
                        {habit.title}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-sans text-sm text-zinc-600">{habit.type}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-sans text-sm text-zinc-600">{habit.subject || '-'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-sans text-sm text-zinc-600">{habit.frequency}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getStatusColor(habit.status)}`}>
                        {habit.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-zinc-900 transition-all"
                            style={{ width: `${habit.progress}%` }}
                          ></div>
                        </div>
                        <span className="font-mono text-xs text-zinc-500">{habit.progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {habit.current_streak > 0 && (
                        <span className="font-mono text-sm text-orange-600 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          {habit.current_streak}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openDetailModal(habit)}
                          className="p-1 hover:bg-zinc-100 rounded transition-colors"
                          data-testid={`edit-habit-${habit.id}`}
                        >
                          <Pencil className="w-4 h-4 text-zinc-600" />
                        </button>
                        <button
                          onClick={() => handleDelete(habit.id)}
                          className="p-1 hover:bg-red-50 rounded transition-colors"
                          data-testid={`delete-habit-${habit.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-mono text-2xl font-semibold tracking-tight text-zinc-800">
                Edit Habit
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Title</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Type</Label>
                  <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                    <SelectTrigger data-testid="edit-habit-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[100]" data-testid="edit-habit-type-options">
                      <SelectItem value="Habit" data-testid="edit-type-option-habit">Habit</SelectItem>
                      <SelectItem value="Study Task" data-testid="edit-type-option-study">Study Task</SelectItem>
                      <SelectItem value="Goal" data-testid="edit-type-option-goal">Goal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Frequency</Label>
                  <Select value={formData.frequency} onValueChange={(value) => setFormData({ ...formData, frequency: value })}>
                    <SelectTrigger data-testid="edit-habit-frequency-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[100]" data-testid="edit-habit-frequency-options">
                      <SelectItem value="Daily" data-testid="edit-frequency-option-daily">Daily</SelectItem>
                      <SelectItem value="Weekly" data-testid="edit-frequency-option-weekly">Weekly</SelectItem>
                      <SelectItem value="Custom" data-testid="edit-frequency-option-custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger data-testid="edit-habit-status-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[100]" data-testid="edit-habit-status-options">
                      <SelectItem value="Not Started" data-testid="edit-status-option-not-started">Not Started</SelectItem>
                      <SelectItem value="In Progress" data-testid="edit-status-option-in-progress">In Progress</SelectItem>
                      <SelectItem value="Completed" data-testid="edit-status-option-completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Progress (%)</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.progress}
                    onChange={(e) => setFormData({ ...formData, progress: parseFloat(e.target.value) })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Subject/Category</Label>
                <Input
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase tracking-wider text-zinc-400">Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={4}
                />
              </div>
              {selectedHabit && (
                <div className="flex items-center gap-4 pt-4 border-t border-zinc-200">
                  <div className="text-sm">
                    <p className="font-mono text-xs uppercase tracking-wider text-zinc-400 mb-1">Current Streak</p>
                    <p className="font-sans text-lg font-semibold text-zinc-900">{selectedHabit.current_streak} days</p>
                  </div>
                  <div className="text-sm">
                    <p className="font-mono text-xs uppercase tracking-wider text-zinc-400 mb-1">Best Streak</p>
                    <p className="font-sans text-lg font-semibold text-zinc-900">{selectedHabit.best_streak} days</p>
                  </div>
                </div>
              )}
              <Button type="submit" className="w-full bg-zinc-900 text-white hover:bg-zinc-800">
                Update Habit
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default HabitsTable;