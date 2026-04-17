import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { UserPlus, PlusCircle, Activity } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [friends, setFriends] = useState([]);
  const [expenses, setExpenses] = useState([]);
  
  // Form States
  const [friendName, setFriendName] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemAmount, setItemAmount] = useState('');
  const [buyerId, setBuyerId] = useState('');
  
  // Modal State
  const [vibeResult, setVibeResult] = useState(null);

  // Auth Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSession(session));
    return () => subscription.unsubscribe();
  }, []);

  const handleAddFriend = async (e) => {
    e.preventDefault();
    if (!friendName) return;
    
    const newFriend = { id: crypto.randomUUID(), name: friendName };
    setFriends([...friends, newFriend]);
    setFriendName('');
    
    // SUPABASE INSERT (Uncomment when DB is ready)
    // await supabase.from('tab_members').insert([{ name: newFriend.name, tab_id: 'CURRENT_TAB_ID' }]);
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!itemName || !itemAmount || !buyerId) return;

    const newExpense = { 
      id: crypto.randomUUID(), 
      itemName, 
      amount: parseFloat(itemAmount), 
      buyerId 
    };
    
    setExpenses([...expenses, newExpense]);
    setItemName('');
    setItemAmount('');
    
    // SUPABASE INSERT (Uncomment when DB is ready)
    // await supabase.from('expenses').insert([{ item_name: itemName, amount: parseFloat(itemAmount), member_id: buyerId, tab_id: 'CURRENT_TAB_ID' }]);
  };

  const calculateVibe = () => {
    if (friends.length === 0 || expenses.length === 0) return;

    const totalBill = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const equalShare = totalBill / friends.length;

    // Calculate how much each person spent
    const spentByPerson = {};
    friends.forEach(f => spentByPerson[f.id] = 0);
    expenses.forEach(exp => {
      if (spentByPerson[exp.buyerId] !== undefined) {
        spentByPerson[exp.buyerId] += exp.amount;
      }
    });

    // Find the max spender
    let maxSpent = 0;
    let maxSpenderName = '';
    
    for (const friend of friends) {
      if (spentByPerson[friend.id] > maxSpent) {
        maxSpent = spentByPerson[friend.id];
        maxSpenderName = friend.name;
      }
    }

    // Calculate Deviation: ((Max Spent - Equal Share) / Equal Share) * 100
    const deviation = ((maxSpent - equalShare) / equalShare) * 100;
    const isJusticeMode = deviation >= 15;

    setVibeResult({
      mode: isJusticeMode ? 'Justice Mode' : 'Chill Mode',
      totalBill: totalBill.toFixed(2),
      equalShare: equalShare.toFixed(2),
      maxSpender: maxSpenderName,
      maxSpent: maxSpent.toFixed(2),
      deviation: deviation.toFixed(1),
      breakdown: spentByPerson
    });
  };

  // 📧 Handle Email/Password Login & Signup
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Try to sign in
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    
    // If user doesn't exist, try to sign them up instead (Hackathon Style!)
    if (error && error.message.includes("Invalid login credentials")) {
      const { error: signUpError } = await supabase.auth.signUp({ email, password });
      if (signUpError) alert(signUpError.message);
      else alert("Check your email for the confirmation link!");
    } else if (error) {
      alert(error.message);
    }
    setLoading(false);
  };

  // 🌐 Handle Google Login
  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin // Automatically uses your IDX preview URL
      }
    });
    if (error) alert(error.message);
  };

  // --- AUTHENTICATION VIEW ---
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white p-4">
        <div className="bg-slate-800 p-8 rounded-xl shadow-2xl border border-slate-700 max-w-md w-full">
          <h1 className="text-3xl font-bold mb-2 text-center bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">VibeSplit</h1>
          <p className="text-slate-400 text-center mb-8 text-sm">Track expenses, let the vibe decide.</p>
          
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <input 
              type="email" placeholder="Email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 outline-none focus:border-blue-500"
            />
            <input 
              type="password" placeholder="Password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 outline-none focus:border-blue-500"
            />
            <button 
              type="submit" disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 py-2 rounded-lg font-semibold transition-all">
              {loading ? 'Processing...' : 'Login / Sign Up'}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-700"></span></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-slate-800 px-2 text-slate-500">Or continue with</span></div>
          </div>

          <button 
            onClick={handleGoogleLogin}
            className="w-full bg-white text-slate-900 py-2 rounded-lg font-semibold hover:bg-slate-200 transition-all flex items-center justify-center gap-2">
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            Google
          </button>
        </div>
      </div>
    );
  }

  // --- MAIN DASHBOARD VIEW ---
  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <div className="min-h-screen bg-slate-900 text-white p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">VibeSplit Dashboard</h1>
          <button onClick={() => supabase.auth.signOut()} className="text-sm text-slate-400 hover:text-white">Sign Out</button>
        </div>

        {/* Two-Column Desktop Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Left Column: Forms */}
          <div className="space-y-6">
            {/* Add Friend Form */}
            <div className="bg-slate-800/50 backdrop-blur-md p-6 rounded-xl border border-slate-700">
              <h2 className="text-xl font-semibold mb-4 flex items-center"><UserPlus className="mr-2" size={20}/> Add Friends</h2>
              <form onSubmit={handleAddFriend} className="flex gap-4">
                <input 
                  type="text" placeholder="Friend's Name" 
                  value={friendName} onChange={(e) => setFriendName(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-purple-500 outline-none"
                />
                <button type="submit" className="bg-purple-600 hover:bg-purple-700 px-6 py-2 rounded-lg font-medium transition-colors">Add</button>
              </form>
              <div className="mt-4 flex flex-wrap gap-2">
                {friends.map(f => <span key={f.id} className="bg-slate-700 px-3 py-1 rounded-full text-sm">{f.name}</span>)}
              </div>
            </div>

            {/* Add Expense Form */}
            <div className="bg-slate-800/50 backdrop-blur-md p-6 rounded-xl border border-slate-700">
              <h2 className="text-xl font-semibold mb-4 flex items-center"><PlusCircle className="mr-2" size={20}/> Add Expense</h2>
              <form onSubmit={handleAddExpense} className="space-y-4">
                <input 
                  type="text" placeholder="What was bought? (e.g. Pizza)" 
                  value={itemName} onChange={(e) => setItemName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 outline-none"
                />
                <div className="flex gap-4">
                  <input 
                    type="number" placeholder="Amount (₹)" 
                    value={itemAmount} onChange={(e) => setItemAmount(e.target.value)}
                    className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 outline-none"
                  />
                  <select 
                    value={buyerId} onChange={(e) => setBuyerId(e.target.value)}
                    className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 outline-none">
                    <option value="">Who paid?</option>
                    {friends.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 py-2 rounded-lg font-medium transition-colors">Log Expense</button>
              </form>
            </div>
          </div>

          {/* Right Column: Tab & Vibe Check */}
          <div className="flex flex-col">
            <div className="bg-slate-800/50 backdrop-blur-md p-6 rounded-xl border border-slate-700 flex-1 flex flex-col">
              <h2 className="text-xl font-semibold mb-4 border-b border-slate-700 pb-2">Today's Tab</h2>
              
              <div className="flex-1 overflow-y-auto mb-4 space-y-3">
                {expenses.length === 0 ? <p className="text-slate-500 italic">No expenses logged yet.</p> : null}
                {expenses.map(exp => (
                  <div key={exp.id} className="flex justify-between items-center bg-slate-900/50 p-3 rounded-lg">
                    <div>
                      <p className="font-medium">{exp.itemName}</p>
                      <p className="text-xs text-slate-400">Paid by: {friends.find(f => f.id === exp.buyerId)?.name}</p>
                    </div>
                    <p className="font-bold">₹{exp.amount}</p>
                  </div>
                ))}
              </div>

              <div className="mt-auto border-t border-slate-700 pt-4">
                <div className="flex justify-between items-center mb-6">
                  <span className="text-lg text-slate-300">Total Amount:</span>
                  <span className="text-2xl font-bold">₹{totalAmount.toFixed(2)}</span>
                </div>
                <button 
                  onClick={calculateVibe}
                  className="w-full py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-90 transition-opacity flex items-center justify-center shadow-lg">
                  <Activity className="mr-2" /> VIBE CHECK
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Modal / Overlay for Results */}
      {vibeResult && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 border border-slate-600 p-8 rounded-2xl max-w-md w-full shadow-2xl">
            <h2 className="text-3xl font-bold text-center mb-2">
              {vibeResult.mode === 'Chill Mode' ? '🧊 Chill Mode' : '⚖️ Justice Mode'}
            </h2>
            <p className="text-center text-slate-400 mb-6 border-b border-slate-700 pb-4">Recommendation based on vibe algorithm</p>
            
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm"><span className="text-slate-400">Total Bill:</span> <span>₹{vibeResult.totalBill}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-400">Equal Share:</span> <span>₹{vibeResult.equalShare}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-400">Highest Spender:</span> <span>{vibeResult.maxSpender} (₹{vibeResult.maxSpent})</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-400">Spend Deviation:</span> <span className={vibeResult.deviation >= 15 ? 'text-pink-400 font-bold' : 'text-blue-400'}>{vibeResult.deviation}%</span></div>
            </div>

            <div className="bg-slate-900 p-4 rounded-xl mb-6">
              <h3 className="font-semibold mb-2">Final Breakdown:</h3>
              {friends.map(f => (
                <div key={f.id} className="flex justify-between text-sm py-1">
                  <span>{f.name} pays:</span>
                  <span className="font-bold">₹{vibeResult.mode === 'Chill Mode' ? vibeResult.equalShare : vibeResult.breakdown[f.id]?.toFixed(2) || '0.00'}</span>
                </div>
              ))}
            </div>

            <button 
              onClick={() => setVibeResult(null)}
              className="w-full bg-slate-700 hover:bg-slate-600 py-3 rounded-lg font-semibold transition-colors">
              Accept & Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
