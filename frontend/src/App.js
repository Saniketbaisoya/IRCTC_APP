import React, { useState, useEffect, useMemo } from 'react';
import { 
  Train, Utensils, Store, Clock, MapPin, CheckCircle, Package, 
  ChevronRight, Star, AlertTriangle, User, ShoppingBag, Send,
  ArrowLeft, Bell, Info, CheckCircle2, Navigation
} from 'lucide-react';

// --- MOCK DATABASE & INITIAL STATE ---

const MOCK_TRAIN_DB = {
  "1234567890": {
    pnr: "1234567890",
    trainNo: "12951",
    name: "Rajdhani Express",
    passenger: { name: "Rahul Kumar", coach: "B4", seat: "42" },
    route: [
      { id: "s1", code: "NDLS", name: "New Delhi", baseEta: -60 }, // Departed
      { id: "s2", code: "KOTA", name: "Kota Jn", baseEta: 25 },    // Approaching fast (triggers routing)
      { id: "s3", code: "RTM", name: "Ratlam Jn", baseEta: 140 },  // Plenty of time
      { id: "s4", code: "BRC", name: "Vadodara Jn", baseEta: 280 }
    ]
  }
};

const INITIAL_VENDORS = [
  { id: 'v1', name: 'Sharma Bhojnalaya', stationCode: 'KOTA', rating: 4.1, aiScore: 82, reviews: 120, menu: [
    { id: 'm1', name: 'Veg Thali', price: 150, category: 'Meals' },
    { id: 'm2', name: 'Paneer Tikka', price: 180, category: 'Snacks' }
  ]},
  { id: 'v2', name: 'Domino\'s Pizza', stationCode: 'RTM', rating: 4.8, aiScore: 96, reviews: 850, menu: [
    { id: 'm3', name: 'Margherita Pizza', price: 250, category: 'Pizza' },
    { id: 'm4', name: 'Garlic Bread', price: 99, category: 'Sides' }
  ]},
  { id: 'v3', name: 'Rail Rasoai AI-Premium', stationCode: 'RTM', rating: 4.5, aiScore: 90, reviews: 340, menu: [
    { id: 'm5', name: 'Executive Veg Thali', price: 220, category: 'Meals' },
    { id: 'm6', name: 'Masala Dosa', price: 120, category: 'South Indian' }
  ]}
];

// --- MAIN APPLICATION COMPONENT ---

export default function App() {
  // Global State
  const [role, setRole] = useState('CONSUMER'); // 'CONSUMER' | 'VENDOR'
  const [activeVendorId, setActiveVendorId] = useState('v2'); // For Vendor View
  const [timeOffsetMinutes, setTimeOffsetMinutes] = useState(0);
  
  // App Data State
  const [vendors, setVendors] = useState(INITIAL_VENDORS);
  const [orders, setOrders] = useState([]);
  const API_BASE_URL = "https://irctc-app-up93.onrender.com";
  // Notification System
  const [notifications, setNotifications] = useState([]);

  const notify = (message, targetRole, type = 'info') => {
    const id = Date.now() + Math.random();
    setNotifications(prev => [...prev, { id, message, targetRole, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/orders`);
        const data = await response.json();
        setOrders(data);
      } catch (err) {
        console.log("Backend waking up or unreachable...");
      }
    };
    fetchOrders();
  }, []);

  // Handlers
  const advanceTime = (mins) => setTimeOffsetMinutes(prev => prev + mins);
  
  const placeOrder = async (orderData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });
      
      const savedOrder = await response.json();

      // Update local state with the order returned from the backend
      setOrders(prev => [savedOrder, ...prev]);
      
      notify(`Order ${savedOrder.id} placed successfully!`, 'CONSUMER', 'success');
      notify(`New order received from ${orderData.customerName}!`, 'VENDOR', 'success');
    } catch (error) {
      console.error("Error placing order:", error);
      notify("Failed to connect to server.", 'CONSUMER', 'error');
    }
  };

  const updateOrderStatus = (orderId, newStatus) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        // Trigger push notifications based on status change
        if (newStatus === 'ACCEPTED') notify(`Vendor accepted your order ${orderId}!`, 'CONSUMER', 'success');
        if (newStatus === 'PREPARING') notify(`Your food for ${orderId} is being cooked.`, 'CONSUMER', 'info');
        if (newStatus === 'READY') notify(o.deliveryType === 'BERTH' ? `Your order ${orderId} is ready and awaiting delivery.` : `Your order ${orderId} is ready for pickup at the shop!`, 'CONSUMER', 'success');
        if (newStatus === 'DISPATCHED') notify(`Order ${orderId} is out for delivery to your berth!`, 'CONSUMER', 'info');
        if (newStatus === 'COMPLETED') notify(`Order ${orderId} completed successfully. Enjoy your meal!`, 'CONSUMER', 'success');
        
        return { ...o, status: newStatus };
      }
      return o;
    }));
  };

  const submitAiFeedback = (vendorId, rating) => {
    setVendors(prev => prev.map(v => {
      if (v.id === vendorId) {
        const newReviews = v.reviews + 1;
        const newRating = ((v.rating * v.reviews) + rating) / newReviews;
        const newAiScore = Math.min(100, Math.round((newRating / 5) * 100) + (rating >= 4 ? 2 : -5));
        return { ...v, rating: Number(newRating.toFixed(1)), reviews: newReviews, aiScore: newAiScore };
      }
      return v;
    }));
    notify("AI Engine updated global vendor rankings based on your feedback!", "CONSUMER", "success");
    notify("Your AI Quality Score was updated based on recent customer feedback.", "VENDOR", "info");
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-20 text-slate-800 flex flex-col overflow-x-hidden w-full">
      {/* DEMO CONTROL TOOLBAR (Top Fixed) */}
      <div className="bg-gradient-to-r from-blue-950 to-indigo-900 text-white p-3 sm:p-4 shadow-lg sticky top-0 z-50 flex flex-col md:flex-row justify-between items-center gap-4 border-b border-indigo-800 w-full">
        <div className="flex items-center gap-3 font-extrabold text-xl tracking-tight w-full justify-center md:justify-start">
          <div className="bg-white/10 p-1.5 rounded-lg">
            <Train className="text-blue-300" size={24}/>
          </div>
          RailBite <span className="text-indigo-300 font-medium text-sm border border-indigo-400/30 bg-indigo-900/50 px-2 py-0.5 rounded-full ml-1">Live Demo</span>
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-sm font-medium w-full md:w-auto">
          <div className="bg-black/20 px-3 sm:px-4 py-2 rounded-xl flex items-center gap-2 sm:gap-3 border border-white/10 shadow-inner flex-1 justify-center sm:flex-none whitespace-nowrap">
            <Clock size={16} className="text-blue-300"/>
            Time: +{timeOffsetMinutes}m
            <button onClick={() => advanceTime(15)} className="ml-1 sm:ml-2 bg-blue-600 hover:bg-blue-500 text-white px-2 sm:px-3 py-1 rounded-lg text-xs transition shadow-sm font-bold">
              +15m
            </button>
          </div>
          
          <div className="flex bg-black/30 p-1 rounded-xl border border-white/10 flex-1 justify-center sm:flex-none">
            <button 
              onClick={() => setRole('CONSUMER')}
              className={`px-3 sm:px-5 py-2 rounded-lg transition-all duration-300 text-xs sm:text-sm flex-1 sm:flex-none text-center ${role === 'CONSUMER' ? 'bg-blue-600 text-white shadow-md font-bold' : 'text-slate-300 hover:text-white hover:bg-white/5'}`}
            >
              Consumer
            </button>
            <button 
              onClick={() => setRole('VENDOR')}
              className={`px-3 sm:px-5 py-2 rounded-lg transition-all duration-300 text-xs sm:text-sm flex-1 sm:flex-none text-center ${role === 'VENDOR' ? 'bg-teal-600 text-white shadow-md font-bold' : 'text-slate-300 hover:text-white hover:bg-white/5'}`}
            >
              Vendor
            </button>
          </div>
        </div>
      </div>

      {/* GLOBAL TOAST NOTIFICATIONS */}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
        {notifications.filter(n => n.targetRole === role).map(note => (
          <div key={note.id} className={`pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl animate-slide-up max-w-sm border backdrop-blur-md ${note.type === 'success' ? 'bg-emerald-900/90 border-emerald-700 text-white' : 'bg-blue-900/90 border-blue-700 text-white'}`}>
            {note.type === 'success' ? <CheckCircle2 className="text-emerald-400" size={20}/> : <Bell className="text-blue-400" size={20}/>}
            <p className="text-sm font-medium leading-snug">{note.message}</p>
          </div>
        ))}
      </div>

      {/* MAIN VIEWS */}
      <main className="flex-1 w-full max-w-5xl mx-auto mt-6 px-4">
        {role === 'CONSUMER' && (
          <ConsumerApp 
            timeOffset={timeOffsetMinutes} 
            vendors={vendors} 
            orders={orders} 
            placeOrder={placeOrder} 
            submitFeedback={submitAiFeedback}
          />
        )}
        {role === 'VENDOR' && (
          <VendorApp 
            timeOffset={timeOffsetMinutes} 
            vendors={vendors} 
            activeVendorId={activeVendorId}
            setActiveVendorId={setActiveVendorId}
            orders={orders} 
            updateOrderStatus={updateOrderStatus} 
          />
        )}
      </main>

      {/* FOOTER */}
      <footer className="mt-12 py-8 bg-slate-900 text-slate-400 text-center text-sm">
        <p className="font-medium text-slate-300 flex items-center justify-center gap-2 mb-2">
          <Train size={16}/> RailBite E-Catering System
        </p>
        <p>© 2026 RailBite Demo Platform. All rights reserved.</p>
      </footer>
    </div>
  );
}

// ==========================================
// CONSUMER APPLICATION
// ==========================================

function ConsumerApp({ timeOffset, vendors, orders, placeOrder, submitFeedback }) {
  const [pnr, setPnr] = useState('');
  const [activeTrain, setActiveTrain] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [cart, setCart] = useState({ vendor: null, items: [] });
  const [showCheckout, setShowCheckout] = useState(false);
  const [routingAlert, setRoutingAlert] = useState(null);

  const [browsingVendor, setBrowsingVendor] = useState(null);
  const [showPnrPrompt, setShowPnrPrompt] = useState(false);
  const [pnrPromptInput, setPnrPromptInput] = useState('');

  // Enhanced Navigation System (Back Button Logic)
  const goBack = () => {
    if (showCheckout) {
      setShowCheckout(false);
    } else if (showPnrPrompt) {
      setShowPnrPrompt(false);
    } else if (browsingVendor && !activeTrain) {
      setBrowsingVendor(null);
    } else if (selectedStation) {
      setSelectedStation(null);
    } else if (activeTrain) {
      setActiveTrain(null);
      setPnr('');
    }
  };

  const showBackButton = showCheckout || showPnrPrompt || browsingVendor || selectedStation || activeTrain;

  const handlePnrSearch = () => {
    if (MOCK_TRAIN_DB[pnr]) {
      setActiveTrain(MOCK_TRAIN_DB[pnr]);
      setBrowsingVendor(null); 
    } else {
      alert('Mock PNR not found. Try "1234567890"');
    }
  };

  const handlePnrPromptSubmit = () => {
    const train = MOCK_TRAIN_DB[pnrPromptInput];
    if (!train) { 
        alert('Mock PNR not found. Try "1234567890"'); 
        return; 
    }
    
    const station = train.route.find(s => s.code === cart.vendor.stationCode);
    if (!station) {
        alert(`Your train does not pass through ${cart.vendor.stationCode} station where this vendor is located.`);
        return;
    }
    
    const liveEta = station.baseEta - timeOffset;
    if (liveEta <= 0) {
        alert(`Your train has already passed ${cart.vendor.stationCode} station.`);
        return;
    }
    
    setPnr(pnrPromptInput);
    setActiveTrain(train);
    setSelectedStation({...station, liveEta});
    setShowPnrPrompt(false);
    setShowCheckout(true);
  };

  const liveRoute = useMemo(() => {
    if (!activeTrain) return [];
    return activeTrain.route.map(st => ({
      ...st,
      liveEta: st.baseEta - timeOffset
    }));
  }, [activeTrain, timeOffset]);

  const handleStationSelect = (station) => {
    if (station.liveEta <= 0) return; 
    
    if (station.liveEta < 30) {
      const nextStation = liveRoute.find(s => s.liveEta >= 30);
      if (nextStation) {
        setRoutingAlert(`Train is too close to ${station.name} (${station.liveEta} mins). Order routed to next station: ${nextStation.name}.`);
        setSelectedStation(nextStation);
      } else {
        alert("Train is too close to destination to place an order.");
      }
    } else {
      setRoutingAlert(null);
      setSelectedStation(station);
    }
    setCart({ vendor: null, items: [] });
  };

  const addToCart = (vendor, item) => {
    if (cart.vendor && cart.vendor.id !== vendor.id) {
      alert("You can only order from one vendor at a time. Clearing previous cart.");
      setCart({ vendor, items: [{ ...item, quantity: 1 }] });
      return;
    }
    
    setCart(prev => {
      const existing = prev.items.find(i => i.id === item.id);
      if (existing) {
        return { ...prev, items: prev.items.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i) };
      }
      return { vendor, items: [...prev.items, { ...item, quantity: 1 }] };
    });
  };

  const availableVendors = useMemo(() => {
    if (!selectedStation) return [];
    return vendors
      .filter(v => v.stationCode === selectedStation.code)
      .sort((a, b) => b.aiScore - a.aiScore);
  }, [selectedStation, vendors]);

  const myOrders = orders.filter(o => o.pnr === pnr || (activeTrain && o.pnr === activeTrain.pnr));

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Global Navigation Breadcrumb */}
      {showBackButton && (
        <div className="mb-4 flex items-center justify-between">
          <button 
            onClick={goBack} 
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200 font-bold transition-all hover:shadow-md"
          >
            <ArrowLeft size={18}/> Back
          </button>
          
          <div className="hidden sm:flex items-center gap-2 text-sm text-slate-500 font-medium">
            <span className={activeTrain ? "text-blue-600" : ""}>Train Search</span>
            <ChevronRight size={14}/>
            <span className={selectedStation || browsingVendor ? "text-blue-600" : ""}>Menu</span>
            <ChevronRight size={14}/>
            <span className={showCheckout ? "text-blue-600" : ""}>Checkout</span>
          </div>
        </div>
      )}

      {/* Discovery View: No active train yet */}
      {!activeTrain && !browsingVendor && (
        <div className="space-y-10">
          {/* Hero Search Section */}
          <div className="bg-gradient-to-br from-white to-blue-50 p-6 sm:p-10 rounded-3xl shadow-sm border border-blue-100 text-center max-w-2xl mx-auto mt-6 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 text-blue-100 opacity-50"><Train size={150}/></div>
            <Utensils className="mx-auto text-blue-600 mb-6 bg-white p-4 rounded-full shadow-md" size={64} />
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-3 text-slate-900 tracking-tight">Delicious Food on Your Train</h2>
            <p className="text-slate-600 mb-8 text-base sm:text-lg font-medium">Enter your PNR to discover top-rated restaurants along your route.</p>
            
            <div className="flex flex-col sm:flex-row max-w-md mx-auto bg-white p-2 rounded-2xl shadow-lg border border-slate-200 gap-2">
              <input 
                type="text" 
                placeholder="Enter 10-digit PNR" 
                className="flex-1 bg-transparent border-none p-3 focus:ring-0 focus:outline-none text-base sm:text-lg font-mono text-center tracking-widest placeholder:tracking-normal placeholder:font-sans w-full"
                value={pnr}
                onChange={(e) => setPnr(e.target.value)}
              />
              <button onClick={handlePnrSearch} className="bg-blue-600 text-white px-8 py-3 sm:py-auto rounded-xl hover:bg-blue-700 font-bold shadow-md transition-all w-full sm:w-auto">
                Search
              </button>
            </div>
            <p className="text-sm text-blue-400 mt-4 font-medium flex items-center justify-center gap-1"><Info size={14}/> Hint: Use 1234567890 for demo</p>
          </div>

          {/* Browse Vendors Grid */}
          <div>
             <h3 className="font-extrabold text-2xl mb-6 text-slate-800 flex items-center gap-2">
               <Navigation size={24} className="text-blue-600"/> Discover Popular Restaurants
             </h3>
             <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {vendors.map(vendor => (
                    <div 
                      key={vendor.id} 
                      onClick={() => setBrowsingVendor(vendor)} 
                      className="group bg-white p-6 rounded-2xl shadow-sm border border-slate-200 cursor-pointer hover:border-blue-400 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
                    >
                       <div className="flex justify-between items-start mb-2">
                         <h4 className="font-extrabold text-xl text-slate-800 group-hover:text-blue-600 transition-colors">{vendor.name}</h4>
                         <div className="bg-amber-100 text-amber-700 px-2 py-1 rounded-lg flex items-center gap-1 text-sm font-bold">
                           <Star size={14} fill="currentColor"/> {vendor.rating}
                         </div>
                       </div>
                       <p className="text-sm text-slate-500 flex items-center gap-1 mb-4 font-medium"><MapPin size={16} className="text-slate-400"/> {vendor.stationCode} Station</p>
                       <div className="pt-4 border-t border-slate-100">
                          <span className="bg-emerald-50 text-emerald-700 font-bold flex items-center gap-1.5 w-fit px-3 py-1.5 rounded-xl text-sm">
                            <CheckCircle size={16}/> AI Quality Score: {vendor.aiScore}
                          </span>
                       </div>
                    </div>
                ))}
             </div>
          </div>
        </div>
      )}

      {/* Menu View for direct food browsing */}
      {!activeTrain && browsingVendor && !showPnrPrompt && (
         <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white p-8">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-extrabold text-3xl mb-2">{browsingVendor.name}</h3>
                  <p className="text-slate-300 flex items-center gap-2 font-medium text-lg"><MapPin size={18}/> Station: {browsingVendor.stationCode}</p>
                </div>
                <div className="bg-emerald-500/20 text-emerald-400 px-4 py-2 rounded-xl text-sm font-bold border border-emerald-500/30 flex items-center gap-2 backdrop-blur-sm">
                  <CheckCircle size={18}/> AI Premium Score: {browsingVendor.aiScore}
                </div>
              </div>
            </div>
            
            <div className="p-8">
              <h4 className="font-bold text-xl mb-6 text-slate-800 border-b pb-4">Menu Items</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {browsingVendor.menu.map(item => (
                      <div key={item.id} className="flex justify-between items-center p-5 border border-slate-200 rounded-2xl hover:bg-blue-50/50 hover:border-blue-200 transition-all group">
                        <div>
                          <p className="font-bold text-slate-800 text-lg mb-1">{item.name}</p>
                          <p className="text-blue-600 font-extrabold text-lg">₹{item.price}</p>
                        </div>
                        <button onClick={() => addToCart(browsingVendor, item)} className="bg-white text-blue-600 border-2 border-blue-100 group-hover:border-blue-600 hover:bg-blue-600 hover:text-white px-6 py-2.5 rounded-xl shadow-sm font-bold transition-all">Add</button>
                      </div>
                  ))}
              </div>
            </div>
         </div>
      )}

      {/* Route & Orders View (Triggered after PNR is confirmed) */}
      {activeTrain && !showCheckout && (
        <div className="space-y-6">
          {/* Passenger Info Card */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-blue-600">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-800 mb-1">{activeTrain.name} <span className="text-slate-500 font-medium text-lg">({activeTrain.trainNo})</span></h2>
              <div className="flex items-center gap-3 text-sm font-medium mt-2">
                <span className="flex items-center gap-1 bg-slate-100 px-3 py-1 rounded-lg text-slate-700"><User size={16} className="text-slate-400"/> {activeTrain.passenger.name}</span>
                <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg">Coach: {activeTrain.passenger.coach}</span>
                <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg">Seat: {activeTrain.passenger.seat}</span>
              </div>
            </div>
            <div className="bg-slate-900 text-white px-6 py-2 rounded-xl font-bold tracking-widest shadow-md">
              PNR: {activeTrain.pnr}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Col: Route Tracker */}
            <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 self-start lg:sticky lg:top-24 w-full overflow-x-auto">
              <h3 className="font-extrabold text-lg mb-6 flex items-center gap-2 text-slate-800"><MapPin size={20} className="text-blue-600"/> Train Route Schedule</h3>
              <div className="space-y-0">
                {liveRoute.map((station, idx) => (
                  <div 
                    key={station.id} 
                    className={`flex gap-4 cursor-pointer p-3 rounded-xl transition-all ${selectedStation?.id === station.id ? 'bg-blue-50 border border-blue-200 shadow-sm' : 'hover:bg-slate-50 border border-transparent'} ${station.liveEta <= 0 ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                    onClick={() => handleStationSelect(station)}
                  >
                    <div className="flex flex-col items-center">
                      <div className={`w-4 h-4 rounded-full mt-1 border-2 border-white shadow-sm ${station.liveEta <= 0 ? 'bg-slate-400' : station.liveEta < 30 ? 'bg-amber-500 animate-pulse' : 'bg-blue-600'}`}></div>
                      {idx < liveRoute.length - 1 && <div className="w-0.5 h-12 bg-slate-200 my-1"></div>}
                    </div>
                    <div className="pb-4">
                      <p className="font-extrabold text-slate-800">{station.name} <span className="font-medium text-slate-400 text-sm">({station.code})</span></p>
                      <p className={`text-sm font-medium mt-0.5 ${station.liveEta <= 0 ? 'text-slate-500' : station.liveEta < 30 ? 'text-amber-600' : 'text-blue-600'}`}>
                        {station.liveEta <= 0 ? 'Departed' : `Arriving in ${station.liveEta} mins`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Col: Vendors & Menu */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Smart Routing Alert */}
              {routingAlert && (
                <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl shadow-sm flex gap-4 items-start animate-fade-in relative overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500"></div>
                  <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={24} />
                  <div>
                    <h4 className="font-extrabold text-amber-900 text-lg mb-1">Smart Routing Active</h4>
                    <p className="font-medium text-amber-800 leading-relaxed">{routingAlert}</p>
                  </div>
                </div>
              )}

              {!selectedStation ? (
                <div className="bg-white p-12 rounded-2xl shadow-sm border border-slate-200 text-center h-[400px] flex flex-col items-center justify-center text-slate-500">
                  <div className="bg-slate-50 p-6 rounded-full mb-6">
                    <Train size={64} className="text-slate-300"/>
                  </div>
                  <h3 className="font-bold text-xl text-slate-700 mb-2">Select a Station</h3>
                  <p className="font-medium">Choose an upcoming station from the route map<br/>to view available food options.</p>
                </div>
              ) : (
                <div className="space-y-6 animate-slide-up">
                  <div className="flex justify-between items-center bg-slate-900 text-white p-5 rounded-2xl shadow-md">
                    <h3 className="font-extrabold text-xl flex items-center gap-2">
                      Restaurants at {selectedStation.name}
                    </h3>
                    <span className="bg-white/20 text-white px-3 py-1 rounded-lg font-bold border border-white/10 flex items-center gap-2">
                       <Clock size={16}/> ETA: {selectedStation.liveEta} mins
                    </span>
                  </div>
                  
                  {availableVendors.map((vendor, index) => (
                    <div key={vendor.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
                      {index === 0 && <div className="absolute top-0 right-0 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-xs px-4 py-1.5 rounded-bl-xl font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm z-10"><Star size={12} fill="currentColor"/> AI Top Pick</div>}
                      
                      <div className="flex justify-between items-start mb-6 pt-2">
                        <div>
                          <h4 className="font-extrabold text-2xl text-slate-800 mb-2">{vendor.name}</h4>
                          <div className="flex gap-4 text-sm font-medium">
                            <span className="flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-1 rounded-md"><Star size={14} fill="currentColor"/> {vendor.rating} ({vendor.reviews} reviews)</span>
                            <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100"><CheckCircle size={14}/> AI Score: {vendor.aiScore}/100</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 border-t border-slate-100 pt-6">
                        {vendor.menu.map(item => (
                          <div key={item.id} className="flex justify-between items-center p-4 border border-slate-100 rounded-xl bg-slate-50 hover:bg-blue-50 hover:border-blue-200 transition-all group">
                            <div>
                              <p className="font-bold text-slate-800">{item.name}</p>
                              <p className="font-extrabold text-blue-600 mt-1">₹{item.price}</p>
                            </div>
                            <button 
                              onClick={() => addToCart(vendor, item)}
                              className="bg-white border-2 border-blue-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 px-5 py-2 rounded-xl shadow-sm text-sm font-bold transition-all"
                            >
                              Add
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Cart / Checkout Button */}
      {cart.items.length > 0 && !showCheckout && !showPnrPrompt && (
        <div className="fixed bottom-8 right-0 left-0 md:left-auto md:right-8 md:w-96 bg-slate-900 text-white p-4 rounded-2xl shadow-2xl flex justify-between items-center z-40 animate-slide-up border border-slate-700 mx-4 md:mx-0">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 p-3 rounded-xl">
              <ShoppingBag size={24}/>
            </div>
            <div>
              <p className="font-extrabold text-lg leading-tight">{cart.items.reduce((acc, i) => acc + i.quantity, 0)} Items</p>
              <p className="text-sm text-slate-400 font-medium truncate max-w-[150px]">{cart.vendor.name}</p>
            </div>
          </div>
          <button 
            onClick={() => {
              if (!activeTrain) setShowPnrPrompt(true);
              else setShowCheckout(true);
            }}
            className="bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all shadow-lg text-lg"
          >
            Pay ₹{cart.items.reduce((acc, i) => acc + (i.price * i.quantity), 0)}
          </button>
        </div>
      )}

      {/* PNR Prompt Modal for Direct Food Selection Flow */}
      {showPnrPrompt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 animate-slide-up border border-slate-200">
            <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mb-6">
              <Train size={32} className="text-blue-600"/>
            </div>
            <h3 className="text-2xl font-extrabold mb-2 text-slate-800">Enter PNR to Continue</h3>
            <p className="text-slate-500 font-medium mb-6">We need to verify if your train passes through <span className="font-bold text-slate-700">{cart.vendor.stationCode}</span> to deliver your order.</p>
            <input 
              type="text" 
              placeholder="Enter 10-digit PNR (e.g. 1234567890)" 
              className="w-full border-2 border-slate-200 p-4 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 mb-6 font-mono text-lg text-center tracking-widest transition-all"
              value={pnrPromptInput}
              onChange={(e) => setPnrPromptInput(e.target.value)}
            />
            <div className="flex gap-4">
              <button onClick={() => setShowPnrPrompt(false)} className="flex-1 py-3.5 font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">Cancel</button>
              <button onClick={handlePnrPromptSubmit} className="flex-1 py-3.5 font-bold bg-blue-600 text-white rounded-xl shadow-md hover:bg-blue-700 transition-all">Verify PNR</button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && activeTrain && selectedStation && (
        <CheckoutModal 
          cart={cart} 
          station={selectedStation}
          train={activeTrain}
          onClose={() => setShowCheckout(false)} 
          onConfirm={(deliveryType) => {
            placeOrder({
              pnr: activeTrain.pnr,
              customerName: activeTrain.passenger.name,
              coach: activeTrain.passenger.coach,
              seat: activeTrain.passenger.seat,
              vendorId: cart.vendor.id,
              vendorName: cart.vendor.name,
              stationCode: selectedStation.code,
              stationName: selectedStation.name,
              eta: selectedStation.liveEta,
              items: cart.items,
              total: cart.items.reduce((acc, i) => acc + (i.price * i.quantity), 0),
              deliveryType 
            });
            setCart({ vendor: null, items: [] });
            setShowCheckout(false);
          }}
        />
      )}

      {/* Active Orders Section */}
      {myOrders.length > 0 && !showCheckout && !showPnrPrompt && (
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 mt-10">
          <h3 className="font-extrabold text-2xl mb-6 border-b border-slate-100 pb-4 text-slate-800">My Orders</h3>
          <div className="space-y-6">
            {myOrders.map(order => (
              <OrderCard key={order.id} order={order} isConsumer submitFeedback={submitFeedback} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CheckoutModal({ cart, station, train, onClose, onConfirm }) {
  const [deliveryType, setDeliveryType] = useState('BERTH'); 
  const total = cart.items.reduce((acc, i) => acc + (i.price * i.quantity), 0);

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden my-8">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6">
          <h2 className="text-2xl font-extrabold mb-1">Complete Your Order</h2>
          <p className="text-blue-100 font-medium flex items-center gap-1"><Store size={16}/> {cart.vendor.name} • {station.name}</p>
        </div>
        
        <div className="p-8 space-y-8">
          {/* Order Summary */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Order Summary</h3>
            <div className="space-y-3 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
              {cart.items.map(item => (
                <div key={item.id} className="flex justify-between text-sm font-medium text-slate-700">
                  <span>{item.quantity}x {item.name}</span>
                  <span className="font-bold text-slate-900">₹{item.price * item.quantity}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-extrabold text-xl pt-4 mt-3 border-t border-slate-200 text-slate-900">
              <span>Total Pay</span>
              <span className="text-blue-600">₹{total}</span>
            </div>
          </div>

          {/* Delivery Options */}
          <div>
            <h3 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2 text-lg">
              <Package size={20} className="text-blue-600"/> Select Delivery Method
            </h3>
            <div className="grid gap-4">
              <label className={`border-2 p-5 rounded-2xl cursor-pointer flex items-start gap-4 transition-all ${deliveryType === 'BERTH' ? 'border-blue-600 bg-blue-50 shadow-md' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input type="radio" name="delivery" checked={deliveryType === 'BERTH'} onChange={() => setDeliveryType('BERTH')} className="mt-1 w-5 h-5 text-blue-600 focus:ring-blue-500" />
                <div>
                  <p className="font-extrabold text-slate-800 text-lg">Delivery to Berth</p>
                  <p className="text-sm text-slate-500 mt-1 font-medium">Delivered directly to Coach <span className="font-bold text-slate-700">{train.passenger.coach}</span>, Seat <span className="font-bold text-slate-700">{train.passenger.seat}</span> at {station.name}.</p>
                </div>
              </label>

              <label className={`border-2 p-5 rounded-2xl cursor-pointer flex items-start gap-4 transition-all ${deliveryType === 'SHOP_PICKUP' ? 'border-blue-600 bg-blue-50 shadow-md' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input type="radio" name="delivery" checked={deliveryType === 'SHOP_PICKUP'} onChange={() => setDeliveryType('SHOP_PICKUP')} className="mt-1 w-5 h-5 text-blue-600 focus:ring-blue-500" />
                <div>
                  <p className="font-extrabold text-slate-800 text-lg">Pickup from Shop</p>
                  <p className="text-sm text-slate-500 mt-1 font-medium">Show your PNR at the <span className="font-bold text-slate-700">{cart.vendor.name}</span> shop on the platform to collect.</p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <button onClick={onClose} className="flex-1 py-4 font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-all">Cancel</button>
            <button onClick={() => onConfirm(deliveryType)} className="flex-1 py-4 font-extrabold bg-blue-600 text-white rounded-2xl shadow-lg hover:bg-blue-700 hover:shadow-xl transition-all text-lg">Confirm Order</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// VENDOR APPLICATION
// ==========================================

function VendorApp({ timeOffset, vendors, activeVendorId, setActiveVendorId, orders, updateOrderStatus }) {
  const vendor = vendors.find(v => v.id === activeVendorId);
  
  const liveIncomingTrains = useMemo(() => {
    return Object.values(MOCK_TRAIN_DB).map(train => {
      const stationStop = train.route.find(s => s.code === vendor.stationCode);
      if (!stationStop) return null;
      return {
        ...train,
        eta: stationStop.baseEta - timeOffset
      };
    }).filter(t => t && t.eta > -10).sort((a, b) => a.eta - b.eta); 
  }, [vendor, timeOffset]);

  const vendorOrders = orders.filter(o => o.vendorId === vendor.id);
  const pendingOrders = vendorOrders.filter(o => o.status === 'PENDING' || o.status === 'ACCEPTED' || o.status === 'PREPARING');
  const readyOrders = vendorOrders.filter(o => o.status === 'READY' || o.status === 'DISPATCHED');

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Vendor Header */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-slate-800">
        <div>
          <h2 className="text-2xl font-extrabold flex items-center gap-3 mb-2">
            <Store className="text-teal-400" size={28}/> Vendor Command Center
          </h2>
          <div className="flex gap-4 text-sm font-medium bg-white/10 w-fit px-4 py-2 rounded-xl">
            <span className="flex items-center gap-1"><Star size={16} className="text-amber-400" fill="currentColor"/> {vendor.rating} Rating</span>
            <span className="w-px h-5 bg-white/20"></span>
            <span className="flex items-center gap-1 text-teal-300"><CheckCircle size={16}/> AI Score: {vendor.aiScore}</span>
          </div>
        </div>
        <div className="bg-white/5 p-2 rounded-2xl border border-white/10">
          <select 
            value={activeVendorId}
            onChange={(e) => setActiveVendorId(e.target.value)}
            className="w-full sm:w-auto bg-slate-800 text-white border-none rounded-xl p-3 font-bold focus:ring-2 focus:ring-teal-500 cursor-pointer outline-none"
          >
            {vendors.map(v => (
              <option key={v.id} value={v.id}>{v.name} • {v.stationCode}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Col: Live Train Radar */}
        <div className="lg:col-span-1 bg-gradient-to-b from-slate-800 to-slate-900 text-white rounded-3xl shadow-xl overflow-hidden border border-slate-700 flex flex-col h-[400px] lg:h-[700px]">
          <div className="bg-slate-800/80 p-6 border-b border-white/10 backdrop-blur-sm">
            <h3 className="font-extrabold text-lg flex items-center gap-2"><Clock size={20} className="text-teal-400"/> Live Train Radar</h3>
            <p className="text-sm text-slate-400 mt-1 font-medium">Monitoring station: <span className="text-white">{vendor.stationCode}</span></p>
          </div>
          <div className="p-6 space-y-4 flex-1 overflow-y-auto custom-scrollbar">
            {liveIncomingTrains.length === 0 ? (
              <div className="text-slate-400 text-center py-12 flex flex-col items-center">
                <Train size={48} className="opacity-20 mb-4"/>
                <p className="font-medium">No incoming trains tracked.</p>
              </div>
            ) : (
              liveIncomingTrains.map(train => (
                <div key={train.pnr} className="bg-white/5 p-4 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <p className="font-extrabold text-lg">{train.trainNo}</p>
                    <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${train.eta < 15 ? 'bg-red-500/20 text-red-300 border-red-500/30 animate-pulse' : 'bg-teal-500/20 text-teal-300 border-teal-500/30'}`}>
                      {train.eta <= 0 ? 'AT STATION' : `ETA: ${train.eta}m`}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 font-medium truncate">{train.name}</p>
                  
                  {train.eta < 20 && train.eta > 0 && (
                     <div className="mt-3 text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 p-2.5 rounded-xl flex items-center gap-2 font-bold">
                       <AlertTriangle size={14} className="shrink-0"/> 
                       Start preparing orders!
                     </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Col: Orders Management */}
        <div className="lg:col-span-2 space-y-8">
          {/* Actionable Orders */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 min-h-[300px]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
              <h3 className="font-extrabold text-2xl flex items-center gap-3 text-slate-800">
                <Utensils size={24} className="text-teal-600"/> Active Kitchen Orders
              </h3>
              <span className="bg-teal-100 text-teal-800 py-1 px-3 rounded-xl font-bold">{pendingOrders.length}</span>
            </div>
            
            {pendingOrders.length === 0 ? (
              <div className="text-slate-400 text-center py-12 flex flex-col items-center">
                <Package size={48} className="opacity-20 mb-4"/>
                <p className="font-medium text-lg">No active orders right now.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {pendingOrders.map(order => (
                  <OrderCard key={order.id} order={order} isVendor updateOrderStatus={updateOrderStatus} />
                ))}
              </div>
            )}
          </div>

          {/* Ready / Dispatched */}
          <div className="bg-slate-50 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200">
            <h3 className="font-extrabold text-xl mb-6 border-b border-slate-200 pb-4 text-slate-700">Ready for Delivery / Pickup</h3>
            {readyOrders.length === 0 ? (
              <p className="text-slate-400 text-center py-8 font-medium">No ready orders waiting.</p>
            ) : (
              <div className="space-y-6">
                {readyOrders.map(order => (
                  <OrderCard key={order.id} order={order} isVendor updateOrderStatus={updateOrderStatus} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// SHARED COMPONENTS (Order Card)
// ==========================================

function OrderCard({ order, isVendor, isConsumer, updateOrderStatus, submitFeedback }) {
  const [rating, setRating] = useState(5);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const getStatusColor = (status) => {
    switch(status) {
      case 'PENDING': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'ACCEPTED': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'PREPARING': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'READY': return 'bg-green-100 text-green-800 border-green-200';
      case 'DISPATCHED': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'COMPLETED': return 'bg-slate-100 text-slate-600 border-slate-200';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  const getStatusText = (status) => {
    if (status === 'DISPATCHED' && order.deliveryType === 'SHOP_PICKUP') return 'READY FOR PICKUP';
    if (status === 'DISPATCHED') return 'OUT FOR DELIVERY';
    return status;
  };

  const handleFeedback = () => {
    submitFeedback(order.vendorId, rating);
    setFeedbackSubmitted(true);
  };

  return (
    <div className={`border-2 rounded-2xl p-6 shadow-sm bg-white transition-all ${order.status === 'COMPLETED' ? 'opacity-70 border-slate-200' : 'border-slate-200 hover:border-slate-300'}`}>
      <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <span className="font-mono text-sm font-extrabold text-slate-500 bg-slate-100 px-2 py-1 rounded">{order.id}</span>
            <span className={`text-[11px] font-extrabold px-3 py-1 rounded-md border uppercase tracking-widest ${getStatusColor(order.status)}`}>
              {getStatusText(order.status)}
            </span>
            <span className="text-[11px] font-extrabold px-3 py-1 rounded-md bg-slate-800 text-white uppercase tracking-widest">
              {order.deliveryType === 'BERTH' ? 'Berth Delivery' : 'Shop Pickup'}
            </span>
          </div>
          <h4 className="font-extrabold text-xl text-slate-800 mt-2">
            {isVendor ? `${order.customerName}` : order.vendorName}
          </h4>
          <p className="text-sm font-medium text-slate-500 mt-1">
            {isVendor && <span className="font-bold text-slate-700 mr-2">PNR: {order.pnr}</span>}
            Station: <span className="font-bold text-slate-700">{order.stationName}</span> (ETA: {order.eta}m)
          </p>
          {isVendor && order.deliveryType === 'BERTH' && (
             <div className="mt-3 bg-blue-50 border border-blue-100 inline-block px-4 py-2 rounded-xl text-blue-800 font-bold text-sm">
               Deliver to: Coach <span className="text-blue-600">{order.coach}</span>, Seat <span className="text-blue-600">{order.seat}</span>
             </div>
          )}
        </div>
        <div className="text-right">
          <p className="font-extrabold text-2xl text-slate-900">₹{order.total}</p>
          <p className="text-xs font-medium text-slate-400 mt-1">{new Date(order.timestamp).toLocaleTimeString()}</p>
        </div>
      </div>

      <div className="bg-slate-50 rounded-xl p-4 text-sm mb-6 border border-slate-100">
        <ul className="space-y-2">
          {order.items.map((item, idx) => (
            <li key={idx} className="flex justify-between items-center text-slate-700 font-medium">
              <span><span className="font-extrabold bg-slate-200 px-1.5 py-0.5 rounded mr-2 text-slate-600">{item.quantity}x</span> {item.name}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* VENDOR ACTIONS */}
      {isVendor && order.status !== 'COMPLETED' && (
        <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
          {order.status === 'PENDING' && (
            <button onClick={() => updateOrderStatus(order.id, 'ACCEPTED')} className="flex-1 bg-blue-600 text-white py-3 rounded-xl text-sm font-extrabold hover:bg-blue-700 shadow-md transition-colors">Accept Order</button>
          )}
          {order.status === 'ACCEPTED' && (
            <button onClick={() => updateOrderStatus(order.id, 'PREPARING')} className="flex-1 bg-purple-600 text-white py-3 rounded-xl text-sm font-extrabold hover:bg-purple-700 shadow-md transition-colors">Start Cooking</button>
          )}
          {order.status === 'PREPARING' && (
            <button onClick={() => updateOrderStatus(order.id, 'READY')} className="flex-1 bg-emerald-500 text-white py-3 rounded-xl text-sm font-extrabold hover:bg-emerald-600 shadow-md transition-colors">Mark Ready</button>
          )}
          {order.status === 'READY' && order.deliveryType === 'BERTH' && (
            <button onClick={() => updateOrderStatus(order.id, 'DISPATCHED')} className="flex-1 bg-indigo-600 text-white py-3 rounded-xl text-sm font-extrabold hover:bg-indigo-700 shadow-md transition-colors flex items-center justify-center gap-2"><Send size={16}/> Hand to Delivery Boy</button>
          )}
          {order.status === 'READY' && order.deliveryType === 'SHOP_PICKUP' && (
            <button onClick={() => updateOrderStatus(order.id, 'COMPLETED')} className="flex-1 bg-emerald-600 text-white py-3 rounded-xl text-sm font-extrabold hover:bg-emerald-700 shadow-md transition-colors">Customer Picked Up</button>
          )}
          {order.status === 'DISPATCHED' && (
            <button onClick={() => updateOrderStatus(order.id, 'COMPLETED')} className="flex-1 bg-slate-800 text-white py-3 rounded-xl text-sm font-extrabold hover:bg-slate-900 shadow-md transition-colors">Confirm Delivered</button>
          )}
        </div>
      )}

      {/* CONSUMER MESSAGES / ACTIONS */}
      {isConsumer && (
        <div className="pt-4 border-t border-slate-100">
          {/* Dynamic tracking messages based on status */}
          <div className="flex items-start gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="mt-0.5">
              {order.status === 'COMPLETED' ? <CheckCircle2 className="text-emerald-500" size={20}/> : <Clock className="text-blue-500" size={20}/>}
            </div>
            <p className="text-sm font-bold text-slate-700">
              {order.status === 'PENDING' && "Waiting for vendor to accept your order..."}
              {order.status === 'ACCEPTED' && "Order accepted! Kitchen will start preparation soon."}
              {order.status === 'PREPARING' && "Your food is being cooked right now!"}
              {order.status === 'READY' && order.deliveryType === 'BERTH' && "Food is ready! Waiting for delivery partner."}
              {order.status === 'READY' && order.deliveryType === 'SHOP_PICKUP' && <span className="text-emerald-600">Food is ready! Show your PNR at the shop to collect.</span>}
              {order.status === 'DISPATCHED' && <span className="text-indigo-600">Delivery boy is bringing food to your seat!</span>}
              {order.status === 'COMPLETED' && <span className="text-emerald-600">Order Delivered. Enjoy your meal!</span>}
            </p>
          </div>

          {order.status === 'COMPLETED' && !feedbackSubmitted && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-5 rounded-2xl border border-blue-100 animate-slide-up mt-6">
              <h5 className="font-extrabold text-blue-900 text-sm mb-1">Help AI improve vendor rankings!</h5>
              <p className="text-sm text-blue-700 font-medium mb-4">Rate your experience with {order.vendorName}.</p>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(star => (
                    <button key={star} onClick={() => setRating(star)} className="focus:outline-none transform hover:scale-110 transition-all">
                      <Star size={32} fill={rating >= star ? "#F59E0B" : "none"} className={rating >= star ? "text-amber-500 drop-shadow-sm" : "text-slate-300"} />
                    </button>
                  ))}
                </div>
                <button onClick={handleFeedback} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-extrabold shadow-md hover:bg-blue-700 transition-all w-full sm:w-auto">
                  Submit Rating
                </button>
              </div>
            </div>
          )}
          {feedbackSubmitted && (
             <div className="text-sm text-emerald-600 font-extrabold flex items-center gap-2 mt-4 bg-emerald-50 px-4 py-3 rounded-xl border border-emerald-100">
               <CheckCircle2 size={18}/> Feedback processed securely by AI engine.
             </div>
          )}
        </div>
      )}
    </div>
  );
}
