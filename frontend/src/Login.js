import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; 
import './App.css'; 

function Login() {
  const [isLogin, setIsLogin] = useState(true); 
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(''); 
  const [role, setRole] = useState('student');
  
  // OTP States
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otp, setOtp] = useState('');

  // Validation State (For Smooth UX)
  const [errorMsg, setErrorMsg] = useState('');
  
  const navigate = useNavigate();

  // Helper: clear errors when user types
  const clearError = () => setErrorMsg('');

  // --- STRONG VALIDATION LOGIC ---
  const validateInputs = () => {
    // 1. Email Pattern Check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        setErrorMsg("Please enter a valid email address (e.g., user@gmail.com)");
        return false;
    }

    // 2. Password Length Check
    if (password.length < 6) {
        setErrorMsg("Password must be at least 6 characters long.");
        return false;
    }

    // 3. Name Check (Only for Signup)
    if (!isLogin && name.trim().length < 3) {
        setErrorMsg("Name must be at least 3 characters long.");
        return false;
    }

    // 4. OTP Check (Only for Admin Login Step 2)
    if (showOtpInput && (!/^\d{4}$/.test(otp))) {
        setErrorMsg("OTP must be exactly 4 digits.");
        return false;
    }

    return true; // All checks passed
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!validateInputs()) return; // Stop if validation fails

    try {
        // --- ADMIN LOGIN (OTP FLOW) ---
        if (role === 'admin') {
            if (!showOtpInput) {
                // STEP 1: Verify Creds & Send OTP
                const response = await axios.post('http://127.0.0.1:5000/api/admin-login-init', { email, password });
                alert(response.data.message + " (Check VS Code Terminal for the code)");
                setShowOtpInput(true); 
                setErrorMsg('');
            } else {
                // STEP 2: Verify OTP
                const response = await axios.post('http://127.0.0.1:5000/api/admin-login-verify', { email, otp });
                finishLogin(response.data.user);
            }
        } 
        // --- STUDENT LOGIN (NORMAL FLOW) ---
        else {
            const response = await axios.post('http://127.0.0.1:5000/api/login', { email, password });
            finishLogin(response.data.user);
        }
    } catch (error) {
        console.error("Login Error:", error);
        setErrorMsg(error.response?.data?.message || "Server connection failed");
    }
  };

  const finishLogin = (userData) => {
      // Security Check: Ensure the database role matches the selected role
      if (userData.role !== role) {
          setErrorMsg(`Access Denied: Account is registered as ${userData.role.toUpperCase()}`);
          return;
      }
      localStorage.setItem('userRole', userData.role);
      localStorage.setItem('userName', userData.name);
      localStorage.setItem('userId', userData.id); 
      // Smooth navigation without reload
      navigate('/home');
  };

  const handleSignup = async (e) => {
      e.preventDefault();
      if (!validateInputs()) return;

      try {
        await axios.post('http://127.0.0.1:5000/api/signup', { name, email, password, role });
        alert(`Account created successfully! Please login.`);
        setIsLogin(true); 
        setErrorMsg('');
      } catch (error) {
        setErrorMsg(error.response?.data?.message || "Signup failed");
      }
  };

  // Reset form when switching modes
  const switchMode = () => {
      setIsLogin(!isLogin);
      setShowOtpInput(false);
      setErrorMsg('');
      setOtp('');
  };

  return (
    <div className="login-wrapper">
      <div className="login-box">
        <h2 className="login-title">{isLogin ? "Welcome Back" : "Create Account"}</h2>
        
        {/* Role Selection - Always Visible */}
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'center', gap: '20px' }}>
            <label style={{ cursor: 'pointer', fontWeight: role === 'student' ? 'bold' : 'normal', color: role === 'student' ? '#4f46e5' : '#6b7280' }}>
                <input type="radio" value="student" checked={role === 'student'} onChange={() => {setRole('student'); setShowOtpInput(false); clearError();}} style={{ marginRight: '5px' }}/>
                Student
            </label>
            <label style={{ cursor: 'pointer', fontWeight: role === 'admin' ? 'bold' : 'normal', color: role === 'admin' ? '#4f46e5' : '#6b7280' }}>
                <input type="radio" value="admin" checked={role === 'admin'} onChange={() => {setRole('admin'); setShowOtpInput(false); clearError();}} style={{ marginRight: '5px' }}/>
                Admin
            </label>
        </div>

        <form onSubmit={isLogin ? handleLogin : handleSignup} className="login-form">
          {!isLogin && (
            <div className="input-group">
              <input type="text" placeholder="Full Name" value={name} onChange={(e) => {setName(e.target.value); clearError();}} className="login-input"/>
            </div>
          )}
          
          {/* Email & Password - Hidden if waiting for OTP */}
          {!showOtpInput && (
              <>
                <div className="input-group">
                    <input type="text" placeholder="Email Address" value={email} onChange={(e) => {setEmail(e.target.value); clearError();}} className="login-input"/>
                </div>
                <div className="input-group">
                    <input type="password" placeholder="Password (Min 6 chars)" value={password} onChange={(e) => {setPassword(e.target.value); clearError();}} className="login-input"/>
                </div>
              </>
          )}

          {/* OTP Input - Only visible for Admin Step 2 */}
          {showOtpInput && (
             <div className="input-group" style={{animation: 'fadeIn 0.5s'}}>
                <label style={{display:'block', textAlign:'left', marginBottom:'5px', fontWeight:'bold', color: '#4f46e5'}}>Enter 4-Digit OTP:</label>
                <input type="text" placeholder="e.g. 1234" value={otp} onChange={(e) => {setOtp(e.target.value); clearError();}} className="login-input" style={{textAlign:'center', letterSpacing:'5px', fontSize:'1.2rem'}} maxLength="4"/>
                <small style={{display:'block', marginTop:'5px', color:'#6b7280'}}>Check your VS Code Terminal for the code</small>
             </div>
          )}
          
          {/* SMOOTH ERROR MESSAGE UI */}
          {errorMsg && (
            <div style={{ color: '#ef4444', background: '#fee2e2', padding: '10px', borderRadius: '5px', fontSize: '0.9rem', marginTop: '5px', textAlign: 'left' }}>
                ⚠️ {errorMsg}
            </div>
          )}

          <button type="submit" className="login-btn">
            {isLogin ? (showOtpInput ? "Verify OTP & Login" : (role === 'admin' ? "Get OTP" : "Login")) : "Sign Up"}
          </button>
        </form>

        <p className="toggle-text">
          {isLogin ? "New here? " : "Already a member? "}
          <span onClick={switchMode} className="toggle-link">
            {isLogin ? "Create Account" : "Login"}
          </span>
        </p>
      </div>
    </div>
  );
}

export default Login;