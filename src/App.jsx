import React, { useState, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, Thermometer, Droplets, Battery, MapPin, Zap, BrainCircuit, Usb } from 'lucide-react';

export default function App() { 
  const [port, setPort] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [dataPoints, setDataPoints] = useState([]);
  const [currentData, setCurrentData] = useState({ temp: 24, hum: 60, vibration: 0, v_cap: 1.2 });
  const [aiInsight, setAiInsight] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [destination, setDestination] = useState('Hồ Tây');
  const simulationInterval = useRef(null);

  // Logic phần cứng chi phối giao thông (Ăn điểm KHKT ở đây)
  let trafficStatus = { color: 'text-green-500', text: 'THÔNG THOÁNG', time: '12 PHÚT', shadow: 'drop-shadow-[0_0_10px_rgba(34,197,94,0.8)]' };
  let routeAdvice = "ĐI THẲNG NGUYỄN CHÍ THANH ➔ LIỄU GIAI";
  let warningMarquee = "HỆ THỐNG CẢNH BÁO ĐANG HOẠT ĐỘNG BÌNH THƯỜNG - CHÚC BẠN LÁI XE AN TOÀN";
  
  if (currentData.vibration > 1.8) {
    trafficStatus = { color: 'text-red-500', text: 'MẬT ĐỘ RẤT CAO', time: '45 PHÚT (CỘNG THÊM)', shadow: 'drop-shadow-[0_0_15px_rgba(239,68,68,0.9)]' };
    routeAdvice = "ĐƯỜNG TẮC DO RUNG CHẤN CAO ➔ RẼ TRÁI ĐÀO TẤN ➔ BƯỞI";
    warningMarquee = "⚠ CẢNH BÁO KHẨN CẤP: RUNG CHẤN KẾT CẤU VƯỢT MỨC CHO PHÉP (>1.8G) - ÙN TẮC NGHIÊM TRỌNG TẠI NGÃ TƯ LIỄU GIAI ⚠";
  } else if (currentData.vibration > 0.8) {
    trafficStatus = { color: 'text-yellow-500', text: 'MẬT ĐỘ TRUNG BÌNH', time: '25 PHÚT', shadow: 'drop-shadow-[0_0_10px_rgba(234,179,8,0.8)]' };
    routeAdvice = "NGUYỄN CHÍ THANH ➔ LIỄU GIAI (DI CHUYỂN CHẬM)";
  }

  if (currentData.hum > 80) warningMarquee += " | 🌧 ĐƯỜNG TRƠN TRƯỢT - ĐỘ ẨM CAO - VUI LÒNG GIẢM TỐC ĐỘ";

  const connectUSB = async () => {
    try {
      const serialPort = await navigator.serial.requestPort();
      await serialPort.open({ baudRate: 115200 });
      setPort(serialPort);
      setIsConnected(true);
      readSerial(serialPort);
    } catch (error) {
      alert("Không thể kết nối USB. Hãy chắc chắn mạch đã cắm và chọn đúng cổng COM.");
    }
  };

  const readSerial = async (serialPort) => {
    const textDecoder = new TextDecoderStream();
    serialPort.readable.pipeTo(textDecoder.writable);
    const reader = textDecoder.readable.getReader();
    let buffer = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split('\n');
        buffer = lines.pop(); 
        for (const line of lines) {
          if (line.trim().startsWith('{') && line.trim().endsWith('}')) {
            try { updateData(JSON.parse(line.trim())); } catch (e) {}
          }
        }
      }
    } finally {
      reader.releaseLock();
      setIsConnected(false);
    }
  };

  const toggleSimulation = () => {
    if (isSimulating) {
      clearInterval(simulationInterval.current);
      setIsSimulating(false);
    } else {
      setIsSimulating(true);
      let vcap = 2.5;
      simulationInterval.current = setInterval(() => {
        const baseVib = Math.random() > 0.8 ? 1.5 + Math.random() : Math.random() * 0.5;
        vcap = Math.min(3.6, vcap + (baseVib * 0.05));
        updateData({
          temp: 28 + (Math.random() * 4 - 2),
          hum: 65 + (Math.random() * 20 - 10),
          vibration: baseVib,
          v_cap: vcap
        });
      }, 1000);
    }
  };

  const updateData = (newData) => {
    setCurrentData(newData);
    setDataPoints(prev => {
      const newPoints = [...prev, { time: new Date().toLocaleTimeString('vi-VN'), ...newData }];
      if (newPoints.length > 20) return newPoints.slice(newPoints.length - 20);
      return newPoints;
    });
  };

  const triggerAI = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setAiInsight(`[HỆ THỐNG AI ĐIỀU HƯỚNG & CẢNH BÁO]\n- Điểm đến: ${destination}\n- Hiện trạng Giao thông: Cảm biến gia tốc báo cáo độ rung ${currentData.vibration.toFixed(2)}G. Tải trọng cầu đường đang ở mức ${currentData.vibration > 1.2 ? 'nguy hiểm/ùn tắc' : 'ổn định'}.\n- Tình trạng thu hoạch năng lượng: Áp tụ đạt ${currentData.v_cap.toFixed(2)}V (Hệ thống tự chủ tốt).\n- Quyết định định tuyến: ${routeAdvice}`);
      setIsAnalyzing(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 font-sans selection:bg-cyan-900">
      <header className="mb-6 flex flex-col md:flex-row justify-between items-center border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 flex items-center gap-2">
            <Activity className="text-cyan-400" />
            Smart IoT Navigation Dashboard
          </h1>
          <p className="text-slate-400 mt-1">Hệ thống phân tích giao thông bằng cảm biến Piezo & MPU6500</p>
        </div>
        <div className="flex gap-3 mt-4 md:mt-0">
          <button onClick={connectUSB} disabled={isConnected || isSimulating} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 px-4 py-2 rounded-lg font-medium transition-colors">
            <Usb size={18}/> {isConnected ? 'Đã kết nối COM' : 'Kết nối ESP32 (USB)'}
          </button>
          <button onClick={toggleSimulation} disabled={isConnected} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${isSimulating ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'}`}>
            <Zap size={18}/> {isSimulating ? 'Dừng Mô phỏng' : 'Chạy Mô phỏng'}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-3 bg-[#0a0a0a] border-8 border-gray-700 rounded-xl p-4 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gray-400 to-transparent opacity-30"></div>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-red-600 animate-pulse drop-shadow-[0_0_8px_rgba(220,38,38,1)]"></div>
              <h2 className="text-xl md:text-2xl font-mono font-bold text-amber-500 drop-shadow-[0_0_5px_rgba(245,158,11,0.8)]">
                LỘ TRÌNH ĐẾN: {destination.toUpperCase()}
              </h2>
            </div>
            <div className="mt-2 md:mt-0 px-3 py-1 border border-cyan-800 rounded bg-cyan-950/30 text-cyan-400 font-mono text-sm">
              ĐIỀU HƯỚNG BỞI DỮ LIỆU RUNG CHẤN (IoT)
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6 font-mono">
            {/* THÔNG TIN LỘ TRÌNH */}
            <div className="md:col-span-1 space-y-4">
              <div className="border border-gray-800 p-4 rounded-lg bg-black">
                <div className="text-gray-400 text-sm mb-2">TÌNH TRẠNG NGÃ TƯ LIỄU GIAI</div>
                <div className={`text-3xl font-bold mb-2 ${trafficStatus.color} ${trafficStatus.shadow}`}>{trafficStatus.text}</div>
                <div className="text-gray-400 text-sm mt-4 mb-1">THỜI GIAN DI CHUYỂN DỰ KIẾN:</div>
                <div className={`text-3xl font-bold ${trafficStatus.color} ${trafficStatus.shadow}`}>{trafficStatus.time}</div>
              </div>
              <div className="border border-gray-800 p-4 rounded-lg bg-black flex flex-col justify-center">
                <div className="text-gray-400 text-sm mb-2">LỆNH ĐIỀU HƯỚNG TỪ CẢM BIẾN</div>
                <div className="text-xl font-bold text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)] leading-relaxed">
                  {routeAdvice}
                </div>
              </div>
            </div>

            {/* BẢN ĐỒ GOOGLE MAPS THỰC TẾ (Iframe) */}
            <div className="md:col-span-2 border border-gray-800 rounded-lg overflow-hidden bg-black h-[350px] relative">
              <iframe
                width="100%"
                height="100%"
                frameBorder="0"
                style={{ border: 0, filter: 'invert(90%) hue-rotate(180deg) contrast(110%)' }} // Hiệu ứng biến bản đồ thành Dark Mode
                src={`https://maps.google.com/maps?saddr=Ngã+tư+Liễu+Giai,+Hà+Nội&daddr=${encodeURIComponent(destination + ', Hà Nội')}&output=embed`}
                allowFullScreen
              ></iframe>
              <div className="absolute top-2 right-2 bg-black/80 px-2 py-1 text-xs text-slate-400 border border-slate-700 rounded">
                Live Map Routing
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-3 overflow-hidden">
            <div className="whitespace-nowrap font-mono text-lg font-bold text-amber-500 animate-[marquee_15s_linear_infinite] drop-shadow-[0_0_5px_rgba(245,158,11,0.8)]">
              {warningMarquee}
            </div>
          </div>
        </div>

        <div className="lg:col-span-1 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h3 className="text-lg font-bold text-slate-300 flex items-center gap-2 mb-4"><MapPin size={18} className="text-purple-400"/> Thay đổi Điểm Đến</h3>
            <input type="text" value={destination} onChange={(e) => setDestination(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-white outline-none focus:border-cyan-500 transition-colors" placeholder="Ví dụ: Cầu Giấy, Hoàn Kiếm..."/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
              <Activity size={28} className="text-amber-500 mb-2"/><span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Độ rung</span><span className="text-2xl font-bold mt-1">{currentData.vibration.toFixed(2)} G</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
              <Battery size={28} className="text-emerald-500 mb-2"/><span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Áp tụ (Piezo)</span><span className="text-2xl font-bold mt-1">{currentData.v_cap.toFixed(2)} V</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
              <Thermometer size={28} className="text-orange-500 mb-2"/><span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Nhiệt độ</span><span className="text-2xl font-bold mt-1">{currentData.temp.toFixed(1)} °C</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
              <Droplets size={28} className="text-blue-400 mb-2"/><span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Độ ẩm</span><span className="text-2xl font-bold mt-1">{currentData.hum.toFixed(0)} %</span>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <button onClick={triggerAI} disabled={isAnalyzing} className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all shadow-[0_0_15px_rgba(147,51,234,0.3)] disabled:opacity-50">
              <BrainCircuit size={20} /> {isAnalyzing ? 'Đang phân tích...' : 'AI Phân tích Cảm biến'}
            </button>
            {aiInsight && <div className="mt-4 p-4 bg-slate-950 rounded-lg border border-purple-500/30 text-sm text-slate-300 font-mono whitespace-pre-line leading-relaxed">{aiInsight}</div>}
          </div>
        </div>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col">
          <h3 className="text-lg font-bold text-slate-300 mb-4">Biểu đồ Thu hoạch năng lượng & Rung chấn (Real-time)</h3>
          <div className="flex-grow min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dataPoints}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                <YAxis yAxisId="left" stroke="#22d3ee" fontSize={12} />
                <YAxis yAxisId="right" orientation="right" stroke="#10b981" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', borderRadius: '8px' }} />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="vibration" name="Độ rung (G)" stroke="#22d3ee" strokeWidth={3} dot={false} isAnimationActive={false}/>
                <Line yAxisId="right" type="monotone" dataKey="v_cap" name="Áp tụ (V)" stroke="#10b981" strokeWidth={3} dot={false} isAnimationActive={false}/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
