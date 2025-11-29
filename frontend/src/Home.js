import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './App.css';

function Home() {
  const [role, setRole] = useState('student');
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState('');
  
  // Data States
  const [resources, setResources] = useState([]);
  const [counselors, setCounselors] = useState([]);
  const [students, setStudents] = useState([]); // For Admin
  const [bookings, setBookings] = useState([]); // For Admin
  
  // Chat States
  const [activeChatUser, setActiveChatUser] = useState(null); 
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");

  const navigate = useNavigate();

  // Admin Form State
  const [newResource, setNewResource] = useState({ title: '', category: 'General', content: '' });

  // Wrap fetchMessages in useCallback so it can be used in useEffect
  const fetchMessages = useCallback(async (otherUserId) => {
    if (!userId) return;
    try {
        const res = await axios.get(`http://127.0.0.1:5000/api/messages?user1=${userId}&user2=${otherUserId}`);
        setMessages(res.data);
    } catch (err) { console.error("Chat error", err); }
  }, [userId]);
  
  // 1. Initial Authentication Check
  useEffect(() => {
    const savedRole = localStorage.getItem('userRole');
    const savedName = localStorage.getItem('userName');
    const savedId = localStorage.getItem('userId');
    
    if (savedRole && savedId) {
        setRole(savedRole);
        setUserName(savedName);
        setUserId(savedId);
    } else {
        navigate('/'); // Redirect to login if not logged in
    }
  }, [navigate]);

  // 2. Fetch Data based on Role
  useEffect(() => {
    // Only fetch if we have a role and userId set
    if (!role || !userId) return;

    const fetchAllData = async () => {
        try {
            // Everyone sees resources and counselors
            const res1 = await axios.get('http://127.0.0.1:5000/api/resources');
            const res2 = await axios.get('http://127.0.0.1:5000/api/counselors');
            setResources(res1.data);
            setCounselors(res2.data);
            
            // Only Admin sees Students and Bookings
            if (role === 'admin') {
                const res3 = await axios.get('http://127.0.0.1:5000/api/students');
                const res4 = await axios.get('http://127.0.0.1:5000/api/bookings');
                setStudents(res3.data);
                setBookings(res4.data);
            }
        } catch (err) { 
            console.error("Error fetching data:", err); 
        }
    };

    fetchAllData();
  }, [role, userId]);

  // 3. Chat Polling (Refresh messages automatically)
  useEffect(() => {
    let interval;
    if (activeChatUser) {
        fetchMessages(activeChatUser._id); // Initial fetch
        interval = setInterval(() => {
            fetchMessages(activeChatUser._id);
        }, 3000);
    }
    return () => clearInterval(interval);
  }, [activeChatUser, fetchMessages]);


  const handleLogout = () => {
      localStorage.clear();
      navigate('/');
  };

  const handlePostResource = async () => {
    // --- FORM VALIDATION ---
    if (!newResource.title.trim() || !newResource.content.trim()) {
        alert("Please provide both a Title and Content for the resource.");
        return;
    }
    if (newResource.title.length < 5) {
        alert("Title must be at least 5 characters long.");
        return;
    }

    try {
      await axios.post('http://127.0.0.1:5000/api/resources', newResource);
      alert("Career Resource Posted!");
      setNewResource({ title: '', category: 'General', content: '' });
      // Refresh resources list
      const res = await axios.get('http://127.0.0.1:5000/api/resources');
      setResources(res.data);
    } catch (err) {
      alert("Error posting resource.");
    }
  };

  const handleBookSession = async (counselor) => {
    const confirmBooking = window.confirm(`Book a session with ${counselor.name}?`);
    if (confirmBooking) {
      try {
        await axios.post('http://127.0.0.1:5000/api/book', {
          studentId: userId,
          studentName: userName,
          counselorName: counselor.name,
          date: "Tomorrow " + counselor.availableTime
        });
        alert(`Session confirmed with ${counselor.name}!`);
      } catch (err) {
        alert("Booking failed.");
      }
    }
  };

  const startAdminChat = async () => {
      try {
          const res = await axios.get('http://127.0.0.1:5000/api/get-admin');
          setActiveChatUser(res.data); 
      } catch (err) {
          alert("Admin is currently offline or not found.");
      }
  };

  const openChat = (student) => {
      setActiveChatUser(student);
  };

  const sendMessage = async () => {
      if (!newMessage.trim() || !activeChatUser) return;
      try {
          await axios.post('http://127.0.0.1:5000/api/messages', {
              senderId: userId,
              senderName: userName,
              receiverId: activeChatUser._id,
              content: newMessage
          });
          setNewMessage("");
          fetchMessages(activeChatUser._id); // Refresh UI immediately
      } catch (err) { console.error("Send error", err); }
  };

  return (
    <div className="app-container">
      <nav className="navbar">
        <div className="brand">🎓 CareerConnect</div>
        <div className="role-switch" style={{ gap: '20px' }}>
          <span style={{ fontWeight: '600' }}>Hello, {userName} ({role === 'admin' ? 'Admin' : 'Student'})</span>
          <button 
            onClick={handleLogout} 
            style={{ padding: '8px 12px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Logout
          </button>
        </div>
      </nav>

      {/* --- STUDENT VIEW --- */}
      {role === 'student' && (
        <div className="section">
          
          {/* NEW: Button to open chat with Admin */}
          <div style={{ textAlign: 'right', marginBottom: '20px' }}>
              <button 
                onClick={startAdminChat} 
                style={{ background: '#4f46e5', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '30px', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', fontSize: '1rem', fontWeight: 'bold' }}
              >
                  💬 Contact Admin Support
              </button>
          </div>

          <h2>📚 Career Guidance Resources</h2>
          <div className="grid-container">
            {resources.length === 0 ? <p>No resources posted yet.</p> : resources.map(res => (
                <div key={res._id} className="card">
                  <span className="tag">{res.category}</span>
                  <h3>{res.title}</h3>
                  <p>{res.content}</p>
                </div>
            ))}
          </div>

          <h2 style={{marginTop: '50px'}}>🧑‍🏫 Connect with Mentors</h2>
          <div className="grid-container">
            {counselors.map(c => (
              <div key={c._id} className="card" style={{borderColor: '#10b981'}}>
                <h3>{c.name}</h3>
                <p><strong>Expertise:</strong> {c.expertise}</p>
                <p><strong>Slot:</strong> {c.availableTime}</p>
                <button className="btn-primary" style={{background: '#10b981'}} onClick={() => handleBookSession(c)}>
                  Book Session
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- ADMIN VIEW --- */}
      {role === 'admin' && (
        <div className="section">
          <div className="admin-panel">
            <h2>📢 Admin Dashboard</h2>
            
            {/* 1. VIEW ALL STUDENTS TABLE */}
            <h3>👨‍🎓 Registered Students</h3>
            <div style={{ overflowX: 'auto', marginBottom: '30px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                    <thead>
                        <tr style={{ background: '#f3f4f6', textAlign: 'left' }}>
                            <th style={{ padding: '10px' }}>Name</th>
                            <th style={{ padding: '10px' }}>Email</th>
                            <th style={{ padding: '10px' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.length === 0 ? (
                            <tr><td colSpan="3" style={{padding: '10px', textAlign: 'center'}}>No students found (Create a new Student account to test)</td></tr>
                        ) : (
                            students.map(s => (
                                <tr key={s._id}>
                                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>{s.name}</td>
                                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>{s.email}</td>
                                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                                        <button 
                                            onClick={() => openChat(s)}
                                            style={{ background: '#4f46e5', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
                                        >
                                            Chat 💬
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* 2. VIEW ALL BOOKINGS TABLE */}
            <h3>📅 All Booking Sessions</h3>
            <div style={{ overflowX: 'auto', marginBottom: '30px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                    <thead>
                        <tr style={{ background: '#ecfdf5', textAlign: 'left' }}>
                            <th style={{ padding: '10px' }}>Student</th>
                            <th style={{ padding: '10px' }}>Mentor</th>
                            <th style={{ padding: '10px' }}>Time</th>
                            <th style={{ padding: '10px' }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {bookings.length === 0 ? (
                            <tr><td colSpan="4" style={{padding: '10px', textAlign: 'center'}}>No bookings yet</td></tr>
                        ) : (
                            bookings.map(b => (
                                <tr key={b._id}>
                                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>{b.studentName}</td>
                                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>{b.counselorName}</td>
                                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>{b.date}</td>
                                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                                        <span style={{ background: '#d1fae5', color: '#065f46', padding: '2px 8px', borderRadius: '10px', fontSize: '0.8rem' }}>
                                            {b.status}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* 3. POST RESOURCES FORM */}
            <h3 style={{ marginTop: '30px', borderTop: '2px solid #eee', paddingTop: '20px' }}>📝 Post Career Advice</h3>
            <label>Title</label>
            <input value={newResource.title} onChange={e => setNewResource({...newResource, title: e.target.value})} placeholder="Resource Title (Min 5 chars)" />
            <label>Category</label>
            <select value={newResource.category} onChange={e => setNewResource({...newResource, category: e.target.value})}>
              <option value="General">General</option>
              <option value="Engineering">Engineering</option>
              <option value="Medical">Medical</option>
              <option value="Arts">Arts</option>
              <option value="Business">Business</option>
            </select>
            <label>Content</label>
            <textarea value={newResource.content} onChange={e => setNewResource({...newResource, content: e.target.value})} rows="3" placeholder="Resource details..." />
            <button className="btn-primary" onClick={handlePostResource}>Publish Resource</button>
          </div>
        </div>
      )}

      {/* --- CHAT MODAL --- */}
      {activeChatUser && (
          <div style={{ position: 'fixed', bottom: '20px', right: '20px', width: '320px', background: 'white', boxShadow: '0 0 10px rgba(0,0,0,0.2)', borderRadius: '10px', display: 'flex', flexDirection: 'column', zIndex: 1000 }}>
              <div style={{ background: '#4f46e5', color: 'white', padding: '10px', borderTopLeftRadius: '10px', borderTopRightRadius: '10px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Chat with {activeChatUser.name}</span>
                  <button onClick={() => setActiveChatUser(null)} style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer' }}>✖</button>
              </div>
              <div style={{ height: '300px', overflowY: 'auto', padding: '10px', background: '#f9fafb' }}>
                  {messages.map(m => (
                      <div key={m._id} style={{ textAlign: m.senderId === userId ? 'right' : 'left', marginBottom: '8px' }}>
                          <div style={{ 
                              display: 'inline-block', 
                              background: m.senderId === userId ? '#4f46e5' : '#e5e7eb', 
                              color: m.senderId === userId ? 'white' : 'black',
                              padding: '8px 12px', 
                              borderRadius: '15px',
                              fontSize: '0.9rem'
                          }}>
                              {m.content}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#888', marginTop: '2px' }}>{new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                      </div>
                  ))}
                  {messages.length === 0 && <p style={{ textAlign: 'center', color: '#ccc' }}>No messages yet.</p>}
              </div>
              <div style={{ padding: '10px', borderTop: '1px solid #eee', display: 'flex' }}>
                  <input 
                    value={newMessage} 
                    onChange={e => setNewMessage(e.target.value)} 
                    placeholder="Type a message..." 
                    style={{ flex: 1, padding: '8px', borderRadius: '5px', border: '1px solid #ddd', marginRight: '5px' }}
                    onKeyPress={e => e.key === 'Enter' && sendMessage()}
                  />
                  <button onClick={sendMessage} style={{ background: '#4f46e5', color: 'white', border: 'none', borderRadius: '5px', padding: '0 10px', cursor: 'pointer' }}>➤</button>
              </div>
          </div>
      )}
    </div>
  );
}

export default Home;