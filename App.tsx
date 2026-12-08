import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  Utensils, 
  Calendar, 
  MessageSquare, 
  User, 
  Flame, 
  TrendingDown, 
  Plus, 
  Check, 
  RefreshCw, 
  Sparkles, 
  Trash2, 
  Droplets,
  Award,
  Sun,
  Moon,
  LogOut,
  Lock,
  Mail,
  ArrowRight
} from 'lucide-react';

interface MealItem {
  id: string;
  name: string;
  mealType: 'Desayuno' | 'Almuerzo' | 'Cena' | 'Snack';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  healthScore: number;
  timestamp: string;
  image?: string;
  itemsDetected?: { name: string; estimatedWeight: string; calories: number }[];
  tips?: string[];
}

interface UserProfile {
  name: string;
  email: string;
  currentWeight: number;
  goalWeight: number;
  dailyCalorieTarget: number;
  waterGoal: number;
  waterConsumed: number;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('nutrilens_auth') === 'true';
  });
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');

  const [activeTab, setActiveTab] = useState<'scanner' | 'dashboard' | 'history' | 'coach'>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  
  // User profile state
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('nutrilens_profile');
    return saved ? JSON.parse(saved) : {
      name: 'Usuario',
      email: 'usuario@nutrilens.ai',
      currentWeight: 75.0,
      goalWeight: 68.0,
      dailyCalorieTarget: 1750,
      waterGoal: 8,
      waterConsumed: 4
    };
  });

  // Meals state for today
  const [todayMeals, setTodayMeals] = useState<MealItem[]>(() => {
    const saved = localStorage.getItem('nutrilens_today_meals');
    return saved ? JSON.parse(saved) : [
      {
        id: '1',
        name: 'Desayuno Proteico con Aguacate y Huevo',
        mealType: 'Desayuno',
        calories: 380,
        protein: 22,
        carbs: 28,
        fat: 16,
        healthScore: 9,
        timestamp: '08:30',
        tips: ['Excelente fuente de proteína matutina', 'Las grasas saludables del aguacate ayudan a la saciedad']
      }
    ];
  });

  // History state
  const [historyLogs, setHistoryLogs] = useState<{ date: string; calories: number; weight: number }[]>(() => {
    const saved = localStorage.getItem('nutrilens_history');
    return saved ? JSON.parse(saved) : [
      { date: 'Ayer', calories: 1680, weight: 75.2 },
      { date: 'Hace 2 días', calories: 1750, weight: 75.3 },
      { date: 'Hace 3 días', calories: 1820, weight: 75.5 }
    ];
  });

  // Settings modal state
  const [showSettings, setShowSettings] = useState(false);

  // Scanner state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [selectedMealType, setSelectedMealType] = useState<'Desayuno' | 'Almuerzo' | 'Cena' | 'Snack'>('Almuerzo');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Coach Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: '¡Hola! Soy tu NutriLens Coach especializado en pérdida de peso y déficit calórico. ¿En qué puedo ayudarte hoy con tus comidas o metas?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem('nutrilens_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('nutrilens_today_meals', JSON.stringify(todayMeals));
  }, [todayMeals]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Start camera when on scanner tab
  useEffect(() => {
    if (isAuthenticated && activeTab === 'scanner' && !capturedImage) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isAuthenticated, activeTab, capturedImage]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreamActive(true);
      }
    } catch (err: any) {
      console.info('Camera not available in this environment, using sample food & upload mode.');
      setCameraError(null);
      setStreamActive(false);
    }
  };

  const sampleFoods = [
    {
      name: 'Ensalada César con Pollo',
      image: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=800&q=80',
      calories: 420,
      protein: 32,
      carbs: 12,
      fat: 24,
      healthScore: 9,
      itemsDetected: [
        { name: 'Pechuga de pollo a la plancha', estimatedWeight: '150g', calories: 220 },
        { name: 'Lechuga romana', estimatedWeight: '100g', calories: 15 },
        { name: 'Aderezo César ligero', estimatedWeight: '30g', calories: 110 },
        { name: 'Queso parmesano rallado', estimatedWeight: '15g', calories: 75 }
      ],
      tips: ['Excelente fuente de proteína magra', 'Alto contenido de fibra y saciedad']
    },
    {
      name: 'Salmón al Horno con Espárragos',
      image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
      calories: 480,
      protein: 38,
      carbs: 8,
      fat: 31,
      healthScore: 10,
      itemsDetected: [
        { name: 'Filete de salmón', estimatedWeight: '180g', calories: 350 },
        { name: 'Espárragos verdes', estimatedWeight: '100g', calories: 30 },
        { name: 'Aceite de oliva virgen', estimatedWeight: '10ml', calories: 90 }
      ],
      tips: ['Rico en ácidos grasos Omega-3', 'Ideal para cena baja en carbohidratos']
    },
    {
      name: 'Bowl de Avena con Frutas y Chía',
      image: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=800&q=80',
      calories: 350,
      protein: 12,
      carbs: 58,
      fat: 8,
      healthScore: 9,
      itemsDetected: [
        { name: 'Avena cocida', estimatedWeight: '200g', calories: 140 },
        { name: 'Arándanos y plátano', estimatedWeight: '80g', calories: 90 },
        { name: 'Semillas de chía', estimatedWeight: '10g', calories: 50 },
        { name: 'Leche descremada', estimatedWeight: '150ml', calories: 70 }
      ],
      tips: ['Excelente fuente de energía matutina y fibra soluble', 'Ayuda a regular el colesterol']
    }
  ];

  const selectSampleFood = (sample: any) => {
    setCapturedImage(sample.image);
    setAnalysisResult({
      dishName: sample.name,
      calories: sample.calories,
      protein: sample.protein,
      carbs: sample.carbs,
      fat: sample.fat,
      healthScore: sample.healthScore,
      itemsDetected: sample.itemsDetected,
      tips: sample.tips
    });
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setStreamActive(false);
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setCapturedImage(dataUrl);
      stopCamera();
      analyzeCapturedImage(dataUrl);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setCapturedImage(dataUrl);
      stopCamera();
      analyzeCapturedImage(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const analyzeCapturedImage = async (imageSrc: string) => {
    setAnalyzing(true);
    setAnalysisResult(null);
    try {
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageSrc, mealType: selectedMealType })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error en el análisis');
      setAnalysisResult(data);
    } catch (err: any) {
      console.error(err);
      alert('Error al analizar la imagen: ' + err.message);
      setCapturedImage(null);
      startCamera();
    } finally {
      setAnalyzing(false);
    }
  };

  const saveScannedMeal = () => {
    if (!analysisResult) return;
    const newMeal: MealItem = {
      id: Date.now().toString(),
      name: analysisResult.dishName || 'Plato analizado',
      mealType: selectedMealType,
      calories: analysisResult.calories || 400,
      protein: analysisResult.protein || 25,
      carbs: analysisResult.carbs || 35,
      fat: analysisResult.fat || 15,
      healthScore: analysisResult.healthScore || 8,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      image: capturedImage || undefined,
      itemsDetected: analysisResult.itemsDetected,
      tips: analysisResult.tips
    };

    setTodayMeals([newMeal, ...todayMeals]);
    setCapturedImage(null);
    setAnalysisResult(null);
    setActiveTab('dashboard');
  };

  const deleteMeal = (id: string) => {
    setTodayMeals(todayMeals.filter(m => m.id !== id));
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail) return;
    
    if (authMode === 'register' && authName) {
      setProfile(prev => ({ ...prev, name: authName, email: authEmail }));
    } else {
      setProfile(prev => ({ ...prev, email: authEmail }));
    }

    localStorage.setItem('nutrilens_auth', 'true');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('nutrilens_auth');
    setIsAuthenticated(false);
  };

  // Calculations for dashboard
  const totalCaloriesConsumed = todayMeals.reduce((acc, m) => acc + m.calories, 0);
  const totalProtein = todayMeals.reduce((acc, m) => acc + m.protein, 0);
  const totalCarbs = todayMeals.reduce((acc, m) => acc + m.carbs, 0);
  const totalFat = todayMeals.reduce((acc, m) => acc + m.fat, 0);

  const caloriePercentage = Math.min(100, Math.round((totalCaloriesConsumed / profile.dailyCalorieTarget) * 100));

  // Chat submit
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    const newMsgs: ChatMessage[] = [...chatMessages, { role: 'user', content: userMsg }];
    setChatMessages(newMsgs);
    setChatLoading(true);

    try {
      const res = await fetch('/api/chat-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMsgs })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setChatMessages([...newMsgs, { role: 'assistant', content: data.reply }]);
    } catch (err: any) {
      console.error(err);
      setChatMessages([...newMsgs, { role: 'assistant', content: 'Lo siento, hubo un error al conectar con tu NutriLens Coach.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  // IF NOT AUTHENTICATED: Show Login / Register screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4 font-sans relative overflow-hidden">
        {/* Background ambient glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="w-full max-w-sm bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white mx-auto shadow-lg shadow-emerald-600/30">
              <Utensils className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">NutriLens</h1>
            <p className="text-xs text-slate-400">Escáner de nutrición para pérdida de peso</p>
          </div>

          {/* Mode Switcher */}
          <div className="flex bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${authMode === 'login' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Iniciar Sesión
            </button>
            <button
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${authMode === 'register' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Registro
            </button>
          </div>

          {/* Auth Form */}
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Nombre Completo</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full bg-slate-800/60 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Correo Electrónico</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  className="w-full bg-slate-800/60 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-800/60 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <span>{authMode === 'login' ? 'Entrar a NutriLens' : 'Crear Cuenta'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setProfile(prev => ({ ...prev, name: 'Usuario de Prueba', email: 'demo@nutrilens.ai' }));
                localStorage.setItem('nutrilens_auth', 'true');
                setIsAuthenticated(true);
              }}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Probar con Cuenta de Prueba (Demo)</span>
            </button>
          </form>

          <div className="text-center">
            <button
              onClick={() => {
                setIsAuthenticated(true);
              }}
              className="text-[11px] text-slate-500 hover:text-emerald-400 transition-colors underline"
            >
              Entrar como invitado / Modo demo
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
            <Utensils className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">NutriLens</h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Déficit calórico & escáner</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Cambiar tema"
          >
            {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
          </button>
          <button 
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
            title="Perfil"
          >
            <User className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 py-4 pb-28 overflow-y-auto">
        
        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5 animate-fadeIn">
            {/* Goal Banner */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-xl shadow-emerald-600/10 relative overflow-hidden">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
              <div className="flex justify-between items-center mb-3">
                <div>
                  <span className="text-xs uppercase tracking-wider font-semibold bg-white/20 px-2.5 py-1 rounded-full">
                    Objetivo: Pérdida de Peso
                  </span>
                  <h2 className="text-2xl font-bold mt-2">Hola, {profile.name}</h2>
                </div>
                <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-md border-2 border-white/30 shrink-0">
                  <img src="/src/assets/images/nutrition_hero_banner_1796752128743.jpg" alt="Nutrición saludable" className="w-full h-full object-cover" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/20 text-sm">
                <div>
                  <span className="text-emerald-100 block text-xs">Peso actual</span>
                  <span className="text-lg font-bold">{profile.currentWeight} kg</span>
                </div>
                <div>
                  <span className="text-emerald-100 block text-xs">Meta</span>
                  <span className="text-lg font-bold">{profile.goalWeight} kg</span>
                </div>
              </div>
            </div>

            {/* Calorie Progress Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Flame className="w-5 h-5 text-amber-500" />
                  Calorías de Hoy
                </h3>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Meta: {profile.dailyCalorieTarget} kcal
                </span>
              </div>

              <div className="flex items-center gap-4 mb-5">
                <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="48" cy="48" r="38" stroke="currentColor" strokeWidth="8" className="text-slate-100 dark:text-slate-800 fill-none" />
                    <circle 
                      cx="48" cy="48" r="38" 
                      stroke="currentColor" 
                      strokeWidth="8" 
                      strokeDasharray={238.7} 
                      strokeDashoffset={238.7 - (238.7 * caloriePercentage) / 100}
                      strokeLinecap="round"
                      className="text-emerald-600 dark:text-emerald-500 fill-none transition-all duration-700" 
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-lg font-extrabold">{totalCaloriesConsumed}</span>
                    <span className="text-[10px] text-slate-400 uppercase">kcal</span>
                  </div>
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Consumidas</span>
                    <span className="font-bold">{totalCaloriesConsumed} kcal</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Restantes</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {Math.max(0, profile.dailyCalorieTarget - totalCaloriesConsumed)} kcal
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div className="bg-emerald-600 dark:bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${caloriePercentage}%` }}></div>
                  </div>
                </div>
              </div>

              {/* Macros Breakdown */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
                <div className="bg-blue-50 dark:bg-blue-950/30 p-2.5 rounded-xl">
                  <span className="block text-[11px] text-blue-600 dark:text-blue-400 font-semibold mb-0.5">Proteínas</span>
                  <span className="text-base font-bold text-slate-800 dark:text-slate-200">{Math.round(totalProtein)}g</span>
                </div>
                <div className="bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-xl">
                  <span className="block text-[11px] text-amber-600 dark:text-amber-400 font-semibold mb-0.5">Carbos</span>
                  <span className="text-base font-bold text-slate-800 dark:text-slate-200">{Math.round(totalCarbs)}g</span>
                </div>
                <div className="bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl">
                  <span className="block text-[11px] text-rose-600 dark:text-rose-400 font-semibold mb-0.5">Grasas</span>
                  <span className="text-base font-bold text-slate-800 dark:text-slate-200">{Math.round(totalFat)}g</span>
                </div>
              </div>
            </div>

            {/* Water Tracker */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Agua Diaria</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{profile.waterConsumed} de {profile.waterGoal} vasos ({profile.waterConsumed * 250} ml)</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setProfile({...profile, waterConsumed: Math.max(0, profile.waterConsumed - 1)})}
                  className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-sm font-bold hover:bg-slate-200 transition-colors"
                >-</button>
                <button 
                  onClick={() => setProfile({...profile, waterConsumed: profile.waterConsumed + 1})}
                  className="w-8 h-8 rounded-lg bg-cyan-600 text-white flex items-center justify-center text-sm font-bold hover:bg-cyan-700 transition-colors shadow-sm"
                >+</button>
              </div>
            </div>

            {/* Today's Meals Section */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Comidas de Hoy</h3>
                <button 
                  onClick={() => setActiveTab('scanner')}
                  className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar con Cámara
                </button>
              </div>

              {todayMeals.length === 0 ? (
                <div className="text-center py-8 bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                  <Utensils className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                  <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">No hay comidas registradas hoy</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Usa la cámara para escanear tu primer plato</p>
                  <button 
                    onClick={() => setActiveTab('scanner')}
                    className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold shadow-md hover:bg-emerald-700 transition-colors"
                  >
                    Escanear Plato
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayMeals.map(meal => (
                    <div key={meal.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {meal.image ? (
                          <img src={meal.image} alt={meal.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 font-bold text-xs">
                            {meal.mealType[0]}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md text-slate-600 dark:text-slate-300">
                              {meal.mealType}
                            </span>
                            <span className="text-[10px] text-slate-400">{meal.timestamp}</span>
                          </div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-0.5">{meal.name}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            P: {meal.protein}g · C: {meal.carbs}g · G: {meal.fat}g
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <span className="block font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">{meal.calories}</span>
                          <span className="text-[10px] text-slate-400">kcal</span>
                        </div>
                        <button 
                          onClick={() => deleteMeal(meal.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SCANNER TAB */}
        {activeTab === 'scanner' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="text-center">
              <h2 className="text-lg font-bold">Escáner de Alimentos</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Apunta con la cámara de tu celular a tu plato para analizar calorías</p>
            </div>

            {/* Meal Type Selector */}
            <div className="flex gap-1 bg-slate-200/60 dark:bg-slate-800 p-1 rounded-xl">
              {(['Desayuno', 'Almuerzo', 'Cena', 'Snack'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setSelectedMealType(type)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${selectedMealType === type ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Camera / Image Box */}
            <div className="relative w-full aspect-[4/3] bg-slate-900 rounded-2xl overflow-hidden shadow-lg flex items-center justify-center">
              {capturedImage ? (
                <img src={capturedImage} alt="Plato capturado" className="w-full h-full object-cover" />
              ) : (
                <>
                  <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${!streamActive ? 'hidden' : ''}`} />
                  {!streamActive && (
                    <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center bg-slate-900 text-white">
                      <Camera className="w-12 h-12 text-emerald-400 mb-2 animate-pulse" />
                      <p className="text-sm font-semibold mb-1">Cámara del Celular Lista</p>
                      <p className="text-xs text-slate-400">Presiona el botón de abajo para tomar foto directamente o elige una muestra.</p>
                    </div>
                  )}
                </>
              )}

              {analyzing && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-white text-center p-6">
                  <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="font-bold text-sm">Analizando plato...</p>
                  <p className="text-xs text-slate-400 mt-1">Estimando calorías, proteínas y carbohidratos</p>
                </div>
              )}
            </div>

            {/* Scanner Controls */}
            {!capturedImage ? (
              <div className="space-y-3">
                <div className="flex gap-3">
                  {streamActive ? (
                    <button
                      onClick={capturePhoto}
                      className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all active:scale-95"
                    >
                      <Camera className="w-5 h-5" />
                      Capturar Cámara
                    </button>
                  ) : (
                    <label className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95">
                      <Camera className="w-5 h-5" />
                      <span>Tomar Foto con Cámara</span>
                      <input type="file" accept="image/*" capture="environment" onChange={handleFileUpload} className="hidden" />
                    </label>
                  )}

                  <label className="px-4 py-3 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-2xl text-xs flex items-center gap-2 cursor-pointer transition-colors">
                    <span>Galería</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>

              </div>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={() => { setCapturedImage(null); setAnalysisResult(null); startCamera(); }}
                  className="flex-1 py-3 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-slate-300 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Repetir Foto
                </button>
                {analysisResult && (
                  <button
                    onClick={saveScannedMeal}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <Check className="w-5 h-5" />
                    Guardar Plato
                  </button>
                )}
              </div>
            )}

            {/* Analysis Result Card */}
            {analysisResult && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4 animate-fadeIn">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-md">
                      Detectado Automáticamente
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">{analysisResult.dishName}</h3>
                  </div>
                  <div className="bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1">
                    <Award className="w-4 h-4" /> Salud: {analysisResult.healthScore}/10
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center py-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                  <div>
                    <span className="block text-[10px] text-slate-400">Calorías</span>
                    <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">{analysisResult.calories}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400">Proteína</span>
                    <span className="text-sm font-bold">{analysisResult.protein}g</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400">Carbos</span>
                    <span className="text-sm font-bold">{analysisResult.carbs}g</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400">Grasas</span>
                    <span className="text-sm font-bold">{analysisResult.fat}g</span>
                  </div>
                </div>

                {analysisResult.itemsDetected && analysisResult.itemsDetected.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Ingredientes Identificados:</h4>
                    <div className="space-y-1.5">
                      {analysisResult.itemsDetected.map((item: any, idx: number) => (
                        <div key={idx} className="flex justify-between text-xs bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
                          <span className="font-medium">{item.name} ({item.estimatedWeight})</span>
                          <span className="text-slate-500">{item.calories} kcal</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analysisResult.tips && analysisResult.tips.length > 0 && (
                  <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 rounded-xl p-3">
                    <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Consejos para Pérdida de Peso:
                    </h4>
                    <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                      {analysisResult.tips.map((tip: string, idx: number) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <div className="space-y-4 animate-fadeIn">
            <div>
              <h2 className="text-lg font-bold">Historial y Progreso</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Registro de calorías y evolución de peso</p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-emerald-600" /> Evolución de Peso
              </h3>
              <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                <div>
                  <span className="text-xs text-slate-400">Peso Inicial</span>
                  <p className="font-bold text-base">76.5 kg</p>
                </div>
                <div className="text-center">
                  <span className="text-xs text-slate-400">Actual</span>
                  <p className="font-bold text-base text-emerald-600">{profile.currentWeight} kg</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400">Meta</span>
                  <p className="font-bold text-base text-teal-600">{profile.goalWeight} kg</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" /> Días Anteriores
              </h3>
              <div className="space-y-2">
                {historyLogs.map((log, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{log.date}</span>
                      <span className="block text-slate-400 text-[10px]">Peso: {log.weight} kg</span>
                    </div>
                    <div className="text-right">
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400">{log.calories} kcal</span>
                      <span className="block text-[10px] text-slate-400">Déficit óptimo</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* COACH TAB */}
        {activeTab === 'coach' && (
          <div className="flex flex-col h-[calc(100vh-180px)] animate-fadeIn">
            <div className="mb-3">
              <h2 className="text-lg font-bold">NutriLens Coach</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pregúntame sobre recetas, calorías o tips de déficit</p>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 mb-3">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${msg.role === 'user' ? 'bg-emerald-600 text-white rounded-br-none' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none shadow-sm'}`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-bl-none px-4 py-3 text-xs text-slate-400 flex items-center gap-2 shadow-sm">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce delay-100"></div>
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce delay-200"></div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="flex gap-2 overflow-x-auto pb-2 shrink-0">
              <button 
                onClick={() => setChatInput('¿Qué puedo cenar hoy bajo en calorías y alto en proteína?')}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full text-[11px] font-medium whitespace-nowrap hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                🥗 Ideas de cena ligera
              </button>
              <button 
                onClick={() => setChatInput('¿Cómo mantengo el déficit calórico sin pasar hambre?')}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full text-[11px] font-medium whitespace-nowrap hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                🔥 Controlar el hambre
              </button>
              <button 
                onClick={() => setChatInput('¿Cuánta proteína necesito consumir al día para mi peso?')}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full text-[11px] font-medium whitespace-nowrap hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                🥩 Calcular proteína
              </button>
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendChat} className="flex gap-2 shrink-0">
              <input 
                type="text" 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Escribe tu duda nutricional..."
                className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button 
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-all"
              >
                Enviar
              </button>
            </form>
          </div>
        )}

      </main>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-6 py-2.5 flex justify-between items-center z-30">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'dashboard' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Utensils className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Diario</span>
        </button>

        <button 
          onClick={() => setActiveTab('scanner')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'scanner' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Camera className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Escáner</span>
        </button>

        <button 
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'history' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Progreso</span>
        </button>

        <button 
          onClick={() => setActiveTab('coach')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'coach' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <MessageSquare className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Coach</span>
        </button>
      </nav>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base">Configuración de Perfil</h3>
              <button 
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 font-medium mb-1">Nombre</label>
                <input 
                  type="text" 
                  value={profile.name} 
                  onChange={(e) => setProfile({...profile, name: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 font-medium mb-1">Correo</label>
                <input 
                  type="email" 
                  value={profile.email} 
                  onChange={(e) => setProfile({...profile, email: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 font-medium mb-1">Peso Actual (kg)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={profile.currentWeight} 
                    onChange={(e) => setProfile({...profile, currentWeight: parseFloat(e.target.value) || 0})}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 font-medium mb-1">Peso Meta (kg)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={profile.goalWeight} 
                    onChange={(e) => setProfile({...profile, goalWeight: parseFloat(e.target.value) || 0})}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 font-medium mb-1">Meta Diaria de Calorías (kcal)</label>
                <input 
                  type="number" 
                  value={profile.dailyCalorieTarget} 
                  onChange={(e) => setProfile({...profile, dailyCalorieTarget: parseInt(e.target.value) || 1800})}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 font-medium mb-1">Meta de Agua (Vasos)</label>
                <input 
                  type="number" 
                  value={profile.waterGoal} 
                  onChange={(e) => setProfile({...profile, waterGoal: parseInt(e.target.value) || 8})}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button 
                onClick={() => setShowSettings(false)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition-all"
              >
                Guardar Cambios
              </button>
              <button 
                onClick={handleLogout}
                className="w-full py-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-rose-100 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
