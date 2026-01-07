import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('');
  const [signupCode, setSignupCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!role) {
      toast.error('Please select a role');
      return;
    }
    if (!signupCode) {
      toast.error('Please enter signup code');
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/register`, {
        email,
        password,
        full_name: fullName,
        role,
        signup_code: signupCode,
      });
      login(response.data.access_token, response.data.user);
      toast.success('Account created successfully!');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-[#151921] border border-[#2A2F3A] rounded-lg p-8" data-testid="register-form">
          <h1 className="text-3xl font-bold text-white mb-2">Create Account</h1>
          <p className="text-[#94A3B8] mb-6">Join the team</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="fullName" className="text-[#F8FAFC]">Full Name</Label>
              <Input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                placeholder="John Doe"
                required
                data-testid="register-name-input"
              />
            </div>
            <div>
              <Label htmlFor="email" className="text-[#F8FAFC]">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                placeholder="you@example.com"
                required
                data-testid="register-email-input"
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-[#F8FAFC]">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                placeholder="••••••••"
                required
                data-testid="register-password-input"
              />
            </div>
            <div>
              <Label htmlFor="signupCode" className="text-[#F8FAFC]">Signup Code</Label>
              <Input
                id="signupCode"
                type="text"
                value={signupCode}
                onChange={(e) => setSignupCode(e.target.value)}
                className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1"
                placeholder="Enter your invitation code"
                required
                data-testid="register-signup-code-input"
              />
              <p className="text-xs text-[#94A3B8] mt-1">Contact your admin for the signup code</p>
            </div>
            <div>
              <Label htmlFor="role" className="text-[#F8FAFC]">Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="bg-[#0B0E14] border-[#2A2F3A] text-white mt-1" data-testid="register-role-select">
                  <SelectValue placeholder="Select your role" />
                </SelectTrigger>
                <SelectContent className="bg-[#151921] border-[#2A2F3A]">
                  <SelectItem value="manager" data-testid="role-option-manager">Manager</SelectItem>
                  <SelectItem value="developer" data-testid="role-option-developer">Developer</SelectItem>
                  <SelectItem value="tester" data-testid="role-option-tester">Tester</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              type="submit"
              className="w-full bg-[#5E6AD2] hover:bg-[#4F5AC0] text-white"
              disabled={loading}
              data-testid="register-submit-button"
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </Button>
          </form>
          <p className="text-center text-[#94A3B8] text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-[#5E6AD2] hover:underline" data-testid="login-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}