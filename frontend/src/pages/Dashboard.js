import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CheckCircle2, Circle, TrendingUp, Target, Calendar } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to fetch dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleQuickCheckin = async (habitId) => {
    try {
      await axios.post(`${API}/habits/${habitId}/checkin`, { completed: true });
      toast.success('Habit checked in!');
      fetchStats();
    } catch (error) {
      toast.error('Failed to check in habit');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="font-sans text-base text-zinc-600">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="font-mono text-4xl font-bold tracking-tight text-zinc-900">
            Dashboard
          </h1>
          <p className="font-sans text-base text-zinc-600 mt-2">
            Welcome back, {user?.username}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          <div className="col-span-1 md:col-span-2 lg:col-span-2 row-span-2 bg-white border border-zinc-200 rounded-lg p-6 shadow-sm">
            <div className="relative h-48 mb-6 rounded-md overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1721383168321-a013f8ae890f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwc3R1ZHklMjBkZXNrJTIwY2FsbXxlbnwwfHx8fDE3Njg0ODMwMzh8MA&ixlib=rb-4.1.0&q=85"
                alt="Cover"
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="font-mono text-2xl font-semibold tracking-tight text-zinc-800 mb-4">
              Weekly Progress
            </h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats?.weekly_completion || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: '#71717a' }}
                  tickFormatter={(date) => new Date(date).toLocaleDateString('en', { weekday: 'short' })}
                />
                <YAxis tick={{ fontSize: 12, fill: '#71717a' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e4e4e7', borderRadius: '6px' }}
                />
                <Bar dataKey="completed" fill="#18181b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white border border-zinc-200 rounded-lg p-6 shadow-sm" data-testid="total-habits-card">
            <div className="flex items-center justify-between mb-2">
              <Target className="w-5 h-5 text-zinc-400" strokeWidth={1.5} />
            </div>
            <p className="font-mono text-3xl font-bold text-zinc-900">{stats?.total_habits || 0}</p>
            <p className="font-sans text-sm text-zinc-500 mt-1">Total Habits</p>
          </div>

          <div className="bg-white border border-zinc-200 rounded-lg p-6 shadow-sm" data-testid="completed-today-card">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" strokeWidth={1.5} />
            </div>
            <p className="font-mono text-3xl font-bold text-zinc-900">{stats?.completed_today || 0}</p>
            <p className="font-sans text-sm text-zinc-500 mt-1">Completed Today</p>
          </div>

          <div className="bg-white border border-zinc-200 rounded-lg p-6 shadow-sm" data-testid="completion-percentage-card">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="w-5 h-5 text-blue-600" strokeWidth={1.5} />
            </div>
            <p className="font-mono text-3xl font-bold text-zinc-900">{stats?.completion_percentage || 0}%</p>
            <p className="font-sans text-sm text-zinc-500 mt-1">Completion Rate</p>
            <Progress value={stats?.completion_percentage || 0} className="mt-3 h-2" />
          </div>

          <div className="col-span-1 md:col-span-2 lg:col-span-1 row-span-2 bg-white border border-zinc-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-zinc-400" strokeWidth={1.5} />
              <h3 className="font-mono text-xl font-medium text-zinc-800">Today's Tasks</h3>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto" data-testid="todays-tasks-list">
              {stats?.today_tasks?.length === 0 ? (
                <div className="text-center py-8">
                  <p className="font-sans text-sm text-zinc-500">No habits yet. Create your first habit!</p>
                </div>
              ) : (
                stats?.today_tasks?.map((habit) => (
                  <div
                    key={habit.id}
                    className="flex items-start gap-3 p-3 rounded-md hover:bg-zinc-50 transition-colors group"
                    data-testid={`habit-item-${habit.id}`}
                  >
                    <button
                      onClick={() => handleQuickCheckin(habit.id)}
                      className="mt-0.5 focus:outline-none"
                      data-testid={`checkin-button-${habit.id}`}
                    >
                      <Circle className="w-5 h-5 text-zinc-300 group-hover:text-zinc-600 transition-colors" strokeWidth={2} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="font-sans text-sm font-medium text-zinc-900 truncate">{habit.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-mono text-xs text-zinc-500">{habit.type}</span>
                        {habit.current_streak > 0 && (
                          <span className="font-mono text-xs text-orange-600">
                            🔥 {habit.current_streak} day{habit.current_streak > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;