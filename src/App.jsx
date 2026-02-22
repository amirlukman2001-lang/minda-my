import React, { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import amirImg from './assets/developer.jpg'
import sahzanImg from './assets/partner.jpg'
import AOS from 'aos'
import 'aos/dist/aos.css'

const SUPABASE_URL = 'https://sdbcxzgxmpnmdauccirh.supabase.co'
const SUPABASE_KEY = 'sb_publishable_D_ET6embLxGJrgvX9YpfpA_m2e500GD'
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

function App() {
  // --- STATES AUTH ---
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  // --- STATES ASAL AMIR ---
  const [thought, setThought] = useState("");
  const [mood, setMood] = useState("");
  const [filterMood, setFilterMood] = useState("All"); 
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showClearModal, setShowClearModal] = useState(false);
  const [isBreathing, setIsBreathing] = useState(false);
  const [breatheText, setBreatheText] = useState("Ready?");
  const [dailyQuote, setDailyQuote] = useState("");
  const [articles, setArticles] = useState([]);
  const [feed, setFeed] = useState([]);

  const [userProfile, setUserProfile] = useState(() => {
    const saved = localStorage.getItem("minda-user-profile");
    return saved ? JSON.parse(saved) : { name: "", email: "", bio: "Mindful individual.", avatar: null };
  });

  // --- 1. INITIALIZATION & DATA FETCH ---
  const fetchData = async () => {
    try {
      const { data: thoughtsData, error: tError } = await supabase
        .from('thoughts')
        .select('*')
        .order('id', { ascending: false });

      if (!tError) setFeed(thoughtsData || []);
      
      const { data: articlesData } = await supabase.from('articles').select('*').order('id', { ascending: false });
      if (articlesData) setArticles(articlesData);
    } catch (err) {
      console.log("Error fetching data:", err);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      fetchData();
    });
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      fetchData();
    });

    const quotes = ["Your mind is a garden. Your thoughts are the seeds.", "Small steps lead to big results.", "Peace begins with a smile.", "Be kind to your mind."];
    setDailyQuote(quotes[Math.floor(Math.random() * quotes.length)]);
    
    AOS.init({ duration: 1000, once: false });
    return () => subscription.unsubscribe();
  }, []);

  // --- 2. STORAGE SYNC ---
  useEffect(() => {
    localStorage.setItem("minda-user-profile", JSON.stringify(userProfile));
    if (!userProfile.name && session) setTimeout(() => setShowProfileModal(true), 1000);
  }, [userProfile, session]);

  // --- 3. BREATHING LOGIC ---
  useEffect(() => {
    let interval;
    if (isBreathing) {
      let step = 0;
      const phases = [{ text: "Inhale...", d: 4000 }, { text: "Hold...", d: 2000 }, { text: "Exhale...", d: 4000 }];
      const run = () => {
        setBreatheText(phases[step].text);
        interval = setTimeout(() => { step = (step + 1) % phases.length; run(); }, phases[step].d);
      };
      run();
    }
    return () => clearTimeout(interval);
  }, [isBreathing]);

  // --- 4. CORE ACTIONS ---
  const handleAuth = async (e) => {
    e.preventDefault();
    const { error } = isRegistering 
      ? await supabase.auth.signUp({ email, password }) 
      : await supabase.auth.signInWithPassword({ email, password });
    if (error) alert(error.message);
  };

  const handleSaveThought = async () => {
    if (!thought || !mood) return alert("Select mood and write something.");
    const { data: { session: fs } } = await supabase.auth.getSession();
    const uid = fs?.user?.id || null;

    const { data, error } = await supabase
      .from('thoughts')
      .insert([{ 
        text: thought, 
        emoji: mood, 
        time: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
        user_id: uid 
      }])
      .select();

    if (!error) {
      setFeed([data[0], ...feed]);
      setThought(""); setMood("");
      AOS.refresh();
    }
  };

  const deleteEntry = async (id) => {
    if(window.confirm("Delete?")) {
      const { error } = await supabase.from('thoughts').delete().eq('id', id);
      if (!error) setFeed(feed.filter(item => item.id !== id));
    }
  };

  const handleAddArticle = async (e) => {
    e.preventDefault();
    const newArt = { 
      title: e.target.title.value, 
      tag: e.target.tag.value, 
      desc: e.target.desc.value, 
      content: e.target.content.value 
    };
    const { data, error } = await supabase.from('articles').insert([newArt]).select();
    if (!error) {
      setArticles([data[0], ...articles]);
      setShowAdminModal(false);
    }
  };

  const getMostCommonMood = () => {
    if (feed.length === 0) return null;
    const counts = feed.reduce((acc, curr) => { acc[curr.emoji] = (acc[curr.emoji] || 0) + 1; return acc; }, {});
    return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
  };

  // --- UI: LOGIN SCREEN ---
  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E2E8F0] via-[#CBD5E1] to-[#94A3B8] flex items-center justify-center p-6 text-center">
        <div className="bg-white/90 backdrop-blur-2xl p-10 rounded-[2.5rem] shadow-2xl max-w-md w-full border border-white" data-aos="zoom-in">
          <h1 className="text-4xl font-serif italic mb-2 text-slate-900">minda.my</h1>
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-8 text-center">Personal Mental Space</p>
          <form onSubmit={handleAuth} className="space-y-4">
            <input type="email" placeholder="Gmail Address" className="w-full p-4 rounded-2xl bg-slate-50 border-none outline-none focus:border-slate-400 text-sm" onChange={(e)=>setEmail(e.target.value)} required />
            <input type="password" placeholder="Password" className="w-full p-4 rounded-2xl bg-slate-50 border-none outline-none focus:border-slate-400 text-sm" onChange={(e)=>setPassword(e.target.value)} required />
            <button className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold shadow-xl hover:scale-[1.02] transition-all">
              {isRegistering ? "Register Account" : "Sign In"}
            </button>
          </form>
          <button onClick={() => setIsRegistering(!isRegistering)} className="mt-8 text-slate-400 text-[10px] font-bold uppercase tracking-widest hover:text-slate-600 transition-colors">
            {isRegistering ? "Already have account? Sign In" : "New here? Register Account"}
          </button>
        </div>
      </div>
    );
  }

  // --- UI: MAIN CONTENT ---
  const filteredFeed = filterMood === "All" ? feed : feed.filter(item => item.emoji === filterMood);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E2E8F0] via-[#CBD5E1] to-[#94A3B8] animate-gradient-slow font-sans text-slate-700 pb-20 text-left relative overflow-x-hidden">
      
      {/* 1. BREATHING MODAL */}
      {isBreathing && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/80 backdrop-blur-2xl text-center">
          <div className="flex flex-col items-center">
            <div className={`w-64 h-64 md:w-80 md:h-80 rounded-full border-4 border-white/20 flex items-center justify-center transition-all duration-[4000ms] ${breatheText === "Inhale..." ? "scale-125 bg-white/20 shadow-[0_0_50px_rgba(255,255,255,0.3)]" : breatheText === "Exhale..." ? "scale-75" : "scale-110"}`}>
               <span className="text-white text-3xl font-serif italic tracking-widest">{breatheText}</span>
            </div>
            <button onClick={() => setIsBreathing(false)} className="mt-20 text-white/50 border border-white/20 px-8 py-3 rounded-full hover:text-white transition-all uppercase text-[10px] tracking-widest">End Session</button>
          </div>
        </div>
      )}

      {/* 2. ADMIN MODAL */}
      {showAdminModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xl text-left">
          <form onSubmit={handleAddArticle} className="bg-white/90 backdrop-blur-2xl p-8 rounded-[2rem] shadow-2xl border border-white max-w-lg w-full">
            <h2 className="text-2xl font-serif italic mb-6 text-slate-900 text-left">Add New Article</h2>
            <div className="space-y-4">
              <input name="title" placeholder="Article Title" className="w-full bg-slate-50 rounded-xl px-4 py-3 outline-none border border-slate-100 focus:border-slate-400" required />
              <input name="tag" placeholder="Tag (e.g. Tips, Health)" className="w-full bg-slate-50 rounded-xl px-4 py-3 outline-none border border-slate-100 focus:border-slate-400" required />
              <input name="desc" placeholder="Short Description" className="w-full bg-slate-50 rounded-xl px-4 py-3 outline-none border border-slate-100 focus:border-slate-400" required />
              <textarea name="content" placeholder="Full Content" className="w-full h-32 bg-slate-50 rounded-xl px-4 py-3 outline-none border border-slate-100 focus:border-slate-400 resize-none" required />
            </div>
            <div className="flex gap-4 mt-8">
              <button type="button" onClick={() => setShowAdminModal(false)} className="flex-1 py-4 text-slate-400 font-bold uppercase text-[10px] text-center">Cancel</button>
              <button type="submit" className="flex-1 bg-slate-900 text-white py-4 rounded-xl font-bold shadow-lg text-center">Publish</button>
            </div>
          </form>
        </div>
      )}

      {/* 3. PROFILE MODAL */}
      {showProfileModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white/90 p-8 rounded-[2.5rem] shadow-2xl max-w-sm w-full text-left border border-white" data-aos="zoom-in">
            <h2 className="text-2xl font-serif italic mb-6 text-left">Your Profile</h2>
            <input type="text" placeholder="Your Name" className="w-full bg-slate-50 p-4 rounded-2xl mb-4 outline-none border-none text-left" value={userProfile.name} onChange={(e) => setUserProfile({...userProfile, name: e.target.value})} />
            <textarea placeholder="Tell us about yourself..." className="w-full h-24 bg-slate-50 p-4 rounded-2xl mb-6 outline-none border-none resize-none text-left" value={userProfile.bio} onChange={(e) => setUserProfile({...userProfile, bio: e.target.value})} />
            <button onClick={() => setShowProfileModal(false)} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold shadow-lg text-center">Save Profile</button>
          </div>
        </div>
      )}

      {/* 4. NAV */}
      <nav className="flex justify-between items-center px-6 md:px-12 py-6 bg-white/40 backdrop-blur-xl sticky top-0 z-10 border-b border-white/20 transition-all text-left">
        <h1 className="text-xl md:text-2xl font-light italic font-serif cursor-pointer hover:opacity-70 transition-opacity" onClick={(e) => { if (e.detail === 3) setIsAdmin(true); }}>minda.my</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowProfileModal(true)} className="flex items-center gap-2 bg-white/50 px-3 py-1.5 rounded-full border border-white hover:scale-105 transition-transform shadow-sm">
             <span className="text-[10px] font-bold uppercase">{userProfile.name || "Profile"}</span>
          </button>
          <button onClick={() => { supabase.auth.signOut(); setFeed([]); }} className="bg-white border border-slate-200 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest hover:text-red-500 transition-all shadow-sm text-center">Logout</button>
          {isAdmin && <button onClick={() => setShowAdminModal(true)} className="bg-slate-900 text-white p-2 rounded-full text-xs hover:rotate-90 transition-transform shadow-lg text-center">＋</button>}
        </div>
      </nav>

      <main className="max-w-4xl mx-auto pt-10 px-6 md:px-0">
        <div className="text-center mb-10" data-aos="fade-down">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-4 italic text-center">Daily Affirmation</p>
          <h3 className="text-2xl font-serif italic text-slate-800 mb-8 leading-relaxed max-w-2xl mx-auto italic text-center">"{dailyQuote}"</h3>
          <h2 className="text-4xl md:text-6xl font-black text-slate-900 mb-4 tracking-tight leading-tight text-center text-center">How's your mind, {userProfile.name || "..."}?</h2>
          <button onClick={() => setIsBreathing(true)} className="mt-4 bg-white/40 px-6 py-2 rounded-full border border-white text-[10px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-900 hover:text-white transition-all shadow-sm mx-auto block text-center">Start Breathing Session 🧘‍♂️</button>
        </div>
        
        {/* INPUT BOX */}
        <section className="bg-white/40 backdrop-blur-2xl p-6 md:p-10 rounded-[2rem] shadow-2xl border border-white/50 mb-12 hover:shadow-slate-300 transition-shadow text-left" data-aos="zoom-in">
          <div className="flex flex-wrap gap-3 mb-8 justify-center">
            {['😊', '😔', '😠', '😴', '🤯'].map((emoji) => (
              <button key={emoji} onClick={() => setMood(emoji)} className={`text-3xl p-4 rounded-2xl transition-all duration-500 ${mood === emoji ? "bg-slate-900 scale-110 text-white shadow-2xl rotate-3" : "bg-white/60 hover:bg-white hover:-translate-y-1 shadow-sm"}`}>{emoji}</button>
            ))}
          </div>
          <textarea className="w-full h-32 bg-transparent outline-none text-xl md:text-2xl placeholder:text-slate-400 font-light text-left text-left" placeholder="Write your truth..." value={thought} onChange={(e) => setThought(e.target.value)} />
          <div className="flex justify-end mt-6">
            <button onClick={handleSaveThought} className="w-full md:w-auto bg-slate-900 text-white px-12 py-4 rounded-2xl font-bold shadow-xl hover:bg-slate-800 hover:scale-105 transition-all text-center">Save Thought</button>
          </div>
        </section>

        {/* MOOD SUMMARY */}
        {feed.length > 0 && (
          <div className="bg-white/30 backdrop-blur-md p-6 rounded-[2rem] border border-white/50 mb-12 flex items-center justify-between hover:bg-white/40 transition-colors text-left" data-aos="fade-up">
            <div className="text-left">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 text-left">Your Vibe Check</h4>
              <p className="text-slate-800 font-serif italic text-lg text-left">{userProfile.name || "Friend"}, you've been feeling <span className="text-2xl not-italic ml-1">{getMostCommonMood()}</span> lately.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* FEED LIST */}
          <div className="md:col-span-2 space-y-6 text-left">
            <div className="flex justify-between items-center mb-4 text-left text-left">
              <div className="flex items-center gap-4 text-left">
                <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px] border-l-4 border-slate-800 pl-4 text-left">Historical Echoes</h3>
                {feed.length > 0 && <button onClick={() => setShowClearModal(true)} className="text-[9px] font-black text-slate-400 border border-slate-200 px-3 py-1 rounded-full uppercase bg-white/30 hover:bg-red-50 hover:text-red-400 transition-all text-center text-center">Clear All</button>}
              </div>
              <div className="flex gap-2 bg-white/40 p-1.5 rounded-2xl border border-white/60 overflow-x-auto no-scrollbar">
                {['All', '😊', '😔', '😠', '😴', '🤯'].map((m) => (
                  <button key={m} onClick={() => setFilterMood(m)} className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${filterMood === m ? "bg-slate-900 text-white shadow-lg scale-105" : "text-slate-400 hover:text-slate-600"}`}>{m}</button>
                ))}
              </div>
            </div>

            {filteredFeed.map((item) => (
              <div key={item.id} data-aos="fade-up" className="bg-white/30 backdrop-blur-md p-6 rounded-[1.5rem] border border-white/40 flex justify-between group hover:bg-white/50 hover:-translate-y-1 transition-all duration-300 text-left shadow-sm">
                <div className="flex gap-4 text-left w-full overflow-hidden">
                  <span className="text-3xl group-hover:scale-110 transition-transform flex-shrink-0">{item.emoji}</span>
                  {/* FIX TOK AMIR: Tambah break-words & whitespace-pre-wrap supaya tulisan stay dalam kotak kacak */}
                  <div className="text-left w-full overflow-hidden">
                    <p className="text-slate-700 text-lg leading-relaxed font-light mb-1 break-words whitespace-pre-wrap">{item.text}</p>
                    <span className="text-[10px] text-slate-400 font-black uppercase text-left">{item.time}</span>
                  </div>
                </div>
                <button onClick={() => deleteEntry(item.id)} className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 p-2 transition-all flex-shrink-0">✕</button>
              </div>
            ))}
          </div>

          {/* READS SIDEBAR */}
          <div className="space-y-6 text-left text-left text-left">
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px] border-l-4 border-slate-400 pl-4 text-left">Mindful Reads</h3>
            <input type="text" placeholder="Search articles..." className="w-full bg-white/40 border border-white/60 rounded-2xl px-5 py-3 text-xs outline-none focus:border-slate-800 focus:bg-white/60 transition-all text-left text-left" onChange={(e) => setSearchTerm(e.target.value.toLowerCase())} />
            {articles.filter(art => art.title.toLowerCase().includes(searchTerm) || art.tag.toLowerCase().includes(searchTerm)).map(article => (
              <div key={article.id} data-aos="fade-left" className="bg-white/30 backdrop-blur-md p-6 rounded-[1.5rem] border border-white/40 hover:bg-white/60 hover:scale-[1.02] transition-all cursor-pointer shadow-sm text-left">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block text-left">{article.tag}</span>
                <h4 className="font-bold text-slate-800 mb-1 text-sm text-left">{article.title}</h4>
                <p className="text-[10px] md:text-xs text-slate-500 leading-relaxed text-left">{article.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FOOTER */}
        <footer className="pt-12 border-t border-slate-300/50 text-center" data-aos="fade-up">
          <div className="flex flex-row justify-center gap-10 mb-8 mx-auto text-center">
            <div className="text-center group text-center">
              <img src={amirImg} className="w-16 h-16 rounded-full bg-slate-200 mb-2 mx-auto border-2 border-white shadow-md object-cover" />
              <p className="text-[10px] font-bold text-center uppercase tracking-widest text-slate-900 text-center text-center">Amir Lukman</p>
            </div>
            <div className="text-center group text-center">
              <img src={sahzanImg} className="w-16 h-16 rounded-full bg-slate-200 mb-2 mx-auto border-2 border-white shadow-md object-cover" />
              <p className="text-[10px] font-bold text-center uppercase tracking-widest text-slate-900 text-center text-center">Sahzan Osman</p>
            </div>
          </div>
          <p className="text-slate-600 text-[9px] uppercase tracking-[0.5em] font-medium italic text-center mx-auto text-center text-center">Engineering at UNIMAS</p>
        </footer>
      </main>

      {/* 5. CLEAR HISTORY MODAL */}
      {showClearModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-xl text-center">
          <div className="bg-white/90 p-10 rounded-[2.5rem] shadow-2xl max-w-sm w-full text-center" data-aos="zoom-in">
            <h2 className="text-2xl font-serif italic mb-4 text-center">Clear all echoes?</h2>
            <button onClick={async () => { await supabase.from('thoughts').delete().neq('id', 0); setFeed([]); setShowClearModal(false); }} className="w-full bg-red-500 text-white py-4 rounded-2xl font-bold mb-3 shadow-lg text-center text-center">Yes, Clear All</button>
            <button onClick={() => setShowClearModal(false)} className="w-full bg-slate-100 text-slate-500 py-4 rounded-2xl font-bold text-center text-center">Nevermind</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App