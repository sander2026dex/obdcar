import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  Map,
  Radio,
  Sliders,
  Compass,
  Grid,
  Activity,
  Gauge,
  ZapOff,
  Terminal,
  Music,
  Sun,
  Flame,
  Truck,
  Bike,
  Navigation,
  Lightbulb,
  PenTool,
  Thermometer,
  Search,
  Wifi,
  AlertTriangle,
  Play,
  Pause,
  RefreshCw,
  Cpu,
  Tv,
  Camera,
  Layers,
  Clock,
  Car,
  Trash2,
  Send,
  HelpCircle,
  TrendingDown,
  Eye,
  Plus,
  Compass as CompassIcon,
  Video
} from 'lucide-react';
import { THEMES_LIST, PROTOCOLS_LIST, FAULTS_DB, TRIPS_HISTORY, COMPAT_VEHICLES, DEFAULT_WIDGETS } from './data';
import { DashTheme, SensorValues, DtcFault, OBDProtocol, ConnectionStatus, TripRecord, CustomWidget } from './types';
import { AdasRadarCanvas } from './components/AdasRadarCanvas';
import { CarLauncher } from './components/CarLauncher';

export default function App() {
  // Navigation & Screen States
  const [activeTab, setActiveTab] = useState<'dashboard' | 'diagnostics' | 'gps' | 'dashcam' | 'editor' | 'assistant' | 'trips'>('dashboard');
  const [displayMode, setDisplayMode] = useState<'cockpit' | 'multimedia'>('cockpit');
  const [cockpitCategory, setCockpitCategory] = useState<'panel' | 'performance' | 'motor' | 'dynamics' | 'tpms' | 'options' | 'launcher'>('panel');
  const [activeApp, setActiveApp] = useState<'none' | 'google_maps' | 'waze' | 'spotify'>('none');
  const [showThemeSelector, setShowThemeSelector] = useState<boolean>(false);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const [holdProgress, setHoldProgress] = useState<number>(0);
  
  const holdTimerRef = useRef<any>(null);
  const progressIntervalRef = useRef<any>(null);

  const startHold = (e: React.MouseEvent | React.TouchEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('select') || (e.target as HTMLElement).closest('input') || (e.target as HTMLElement).closest('a')) {
      return;
    }
    
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);

    setIsHolding(true);
    setHoldProgress(0);

    let progress = 0;
    progressIntervalRef.current = setInterval(() => {
      progress += (100 / 8); 
      if (progress >= 100) {
        clearInterval(progressIntervalRef.current);
        setHoldProgress(100);
      } else {
        setHoldProgress(Math.min(100, progress));
      }
    }, 100);

    holdTimerRef.current = setTimeout(() => {
      setIsHolding(false);
      setHoldProgress(0);
      setShowThemeSelector(true);
      if (typeof navigator !== 'undefined' && (navigator as any).vibrate) {
        try {
          (navigator as any).vibrate(80);
        } catch (err) {}
      }
    }, 800);
  };

  const endHold = () => {
    setIsHolding(false);
    setHoldProgress(0);
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const [currentTheme, setCurrentTheme] = useState<DashTheme>('bmw');
  const [selectedVehicle, setSelectedVehicle] = useState<string>('Exportado - BMW M3 E92 V8');
  const [selectedProtocol, setSelectedProtocol] = useState<OBDProtocol>('CAN_BUS');
  const [connection, setConnection] = useState<ConnectionStatus>('connected');
  const [simulating, setSimulating] = useState<boolean>(true);
  const [driveMode, setDriveMode] = useState<'eco' | 'sport' | 'race'>('sport');

  // Real Hardware OBD2 Bluetooth / Serial states and refs for real-car compatibility
  const [connectionMode, setConnectionMode] = useState<'simulated' | 'bluetooth' | 'serial'>('simulated');
  const [showConnectionConfig, setShowConnectionConfig] = useState<boolean>(false);
  const [hardwareLog, setHardwareLog] = useState<string[]>([
    'Iniciado painel de conexão física OBD2.',
    'Disponível para pareamento Bluetooth ou cabo USB com adaptadores ELM327.'
  ]);

  const bluetoothDeviceRef = useRef<any>(null);
  const bluetoothCharacteristicRef = useRef<any>(null);
  const serialPortRef = useRef<any>(null);
  const serialReaderRef = useRef<any>(null);
  const serialWriterRef = useRef<any>(null);
  const obdIntervalRef = useRef<any>(null);

  const addHardwareLog = (message: string) => {
    setHardwareLog((prev) => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev.slice(0, 30)]);
    setObdLogs((prev) => [`[OBD REAL] ${message}`, ...prev.slice(0, 15)]);
  };

  const sendObdCommand = async (command: string) => {
    try {
      if (connectionMode === 'bluetooth' && bluetoothCharacteristicRef.current) {
        const encoder = new TextEncoder();
        const data = encoder.encode(command + "\r");
        await bluetoothCharacteristicRef.current.writeValue(data);
        addHardwareLog(`TX BLE -> ${command}`);
      } else if (connectionMode === 'serial' && serialWriterRef.current) {
        const encoder = new TextEncoder();
        await serialWriterRef.current.write(encoder.encode(command + "\r"));
        addHardwareLog(`TX USB -> ${command}`);
      }
    } catch (err: any) {
      addHardwareLog(`Erro ao enviar comando: ${err.message || err}`);
    }
  };

  const handleRealObdResponse = (raw: string) => {
    const clean = raw.replace(/\s+/g, '').toUpperCase();
    addHardwareLog(`RX <- ${raw.trim()}`);

    // Parse RPM (PID: 010C -> response starts with 410C)
    if (clean.includes("410C")) {
      const idx = clean.indexOf("410C");
      if (idx !== -1 && idx + 8 <= clean.length) {
        const bytesHex = clean.substring(idx + 4, idx + 8);
        const a = parseInt(bytesHex.substring(0, 2), 16);
        const b = parseInt(bytesHex.substring(2, 4), 16);
        if (!isNaN(a) && !isNaN(b)) {
          const rpm = Math.round(((a * 256) + b) / 4);
          setSensors(prev => ({ ...prev, rpm }));
          addHardwareLog(`Parsed RPM: ${rpm}`);
        }
      }
    }

    // Parse Speed (PID: 010D -> 410D)
    if (clean.includes("410D")) {
      const idx = clean.indexOf("410D");
      if (idx !== -1 && idx + 6 <= clean.length) {
        const byteHex = clean.substring(idx + 4, idx + 6);
        const speed = parseInt(byteHex, 16);
        if (!isNaN(speed)) {
          setSensors(prev => ({ ...prev, speed }));
          addHardwareLog(`Parsed Speed: ${speed} km/h`);
        }
      }
    }

    // Coolant Temp (PID: 0105 -> 4105)
    if (clean.includes("4105")) {
      const idx = clean.indexOf("4105");
      if (idx !== -1 && idx + 6 <= clean.length) {
        const byteHex = clean.substring(idx + 4, idx + 6);
        const val = parseInt(byteHex, 16);
        if (!isNaN(val)) {
          const temp = val - 40;
          setSensors(prev => ({ ...prev, coolantTemp: temp }));
          addHardwareLog(`Parsed Coolant Temp: ${temp} °C`);
        }
      }
    }

    // Intake Air Temp (PID: 010F -> 410F)
    if (clean.includes("410F")) {
      const idx = clean.indexOf("410F");
      if (idx !== -1 && idx + 6 <= clean.length) {
        const byteHex = clean.substring(idx + 4, idx + 6);
        const val = parseInt(byteHex, 16);
        if (!isNaN(val)) {
          const temp = val - 40;
          setSensors(prev => ({ ...prev, airTemp: temp }));
        }
      }
    }

    // Battery (PID: 0142 -> 4142)
    if (clean.includes("4142")) {
      const idx = clean.indexOf("4142");
      if (idx !== -1 && idx + 8 <= clean.length) {
        const bytesHex = clean.substring(idx + 4, idx + 8);
        const a = parseInt(bytesHex.substring(0, 2), 16);
        const b = parseInt(bytesHex.substring(2, 4), 16);
        if (!isNaN(a) && !isNaN(b)) {
          const battery = Number((((a * 256) + b) / 1000).toFixed(1));
          setSensors(prev => ({ ...prev, battery }));
        }
      }
    }
  };

  const startHardwarePolling = () => {
    if (obdIntervalRef.current) clearInterval(obdIntervalRef.current);
    
    let commandIdx = 0;
    const pollCommands = ["010C", "010D", "0105", "010F", "0142"]; // RPM, Speed, Temp, Intake Temp, Battery

    obdIntervalRef.current = setInterval(async () => {
      const activeCmd = pollCommands[commandIdx];
      await sendObdCommand(activeCmd);
      commandIdx = (commandIdx + 1) % pollCommands.length;
    }, 400); // Polling rhythm
  };

  const stopHardwarePolling = () => {
    if (obdIntervalRef.current) {
      clearInterval(obdIntervalRef.current);
      obdIntervalRef.current = null;
    }
    try {
      if (bluetoothDeviceRef.current && bluetoothDeviceRef.current.gatt && bluetoothDeviceRef.current.gatt.connected) {
        bluetoothDeviceRef.current.gatt.disconnect();
      }
      if (serialPortRef.current) {
        serialPortRef.current.close().catch(() => {});
      }
    } catch (e) {}
    bluetoothDeviceRef.current = null;
    bluetoothCharacteristicRef.current = null;
    serialPortRef.current = null;
    serialReaderRef.current = null;
    serialWriterRef.current = null;
    setConnectionMode('simulated');
    setConnection('disconnected');
    setSimulating(true);
    addHardwareLog("Conexão com adaptador físico encerrada. Voltando para o Simulador.");
  };

  const connectBluetoothOBD = async () => {
    setConnection('connecting');
    setConnectionMode('bluetooth');
    addHardwareLog("Buscando adaptadores OBD2 BLE... Certifique-se de que o Bluetooth do dispositivo está ligado.");
    try {
      if (!(navigator as any).bluetooth) {
        throw new Error("Web Bluetooth não é suportado pelo seu navegador atual. Use Google Chrome ou Edge em Android/Desktop.");
      }
      const device = await (navigator as any).bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [
          '0000ffe0-0000-1000-8000-00805f9b34fb', // LELink/generic UART
          '0000ffe1-0000-1000-8000-00805f9b34fb', // TI CC2541 Bluetooth serial
          '000018f0-0000-1000-8000-00805f9b34fb', // OBDLink
        ]
      });

      addHardwareLog(`Dispositivo encontrado: ${device.name || 'Dispositivo Sem Nome'}`);
      addHardwareLog("Conectando ao canal GATT...");
      
      const server = await device.gatt.connect();
      addHardwareLog("Conectado ao GATT! Buscando canais seriais OBD2...");

      let characteristic: any = null;
      const services = await server.getPrimaryServices();
      for (const service of services) {
        try {
          const chars = await service.getCharacteristics();
          for (const c of chars) {
            if (c.properties.write || c.properties.writeWithoutResponse) {
              characteristic = c;
              break;
            }
          }
        } catch (e) {
          // Ignore service get error and try next
        }
        if (characteristic) break;
      }

      if (!characteristic) {
        throw new Error("Não foi encontrado canal de gravação serial BLE compatível.");
      }

      bluetoothDeviceRef.current = device;
      bluetoothCharacteristicRef.current = characteristic;
      
      addHardwareLog("Canal de transmissão configurado! Iniciando sincronização ELM327...");
      
      if (characteristic.properties.notify) {
        await characteristic.startNotifications();
        characteristic.addEventListener('characteristicvaluechanged', (event: any) => {
          const value = event.target.value;
          const decoder = new TextDecoder();
          const str = decoder.decode(value);
          handleRealObdResponse(str);
        });
      }

      setConnection('connected');
      setSimulating(false);
      setShowConnectionConfig(false);

      // Send ELM init
      await sendObdCommand("ATZ\r");
      await new Promise(resolve => setTimeout(resolve, 500));
      await sendObdCommand("ATE0\r");
      await new Promise(resolve => setTimeout(resolve, 200));
      await sendObdCommand("ATH0\r");
      await new Promise(resolve => setTimeout(resolve, 200));
      await sendObdCommand("ATSP0\r");

      addHardwareLog("✅ Sincronização ELM327 Bluetooth efetuada com sucesso!");
      startHardwarePolling();
    } catch (err: any) {
      console.error(err);
      addHardwareLog(`❌ Erro no Bluetooth: ${err.message || err.toString()}`);
      setConnection('disconnected');
    }
  };

  const connectSerialOBD = async () => {
    setConnection('connecting');
    setConnectionMode('serial');
    addHardwareLog("Buscando dispositivo OBD2 USB Serial / OTG...");
    try {
      if (!('serial' in navigator)) {
        throw new Error("Web Serial API não suportada. Use Google Chrome ou Edge em Android/Desktop.");
      }
      const port = await (navigator as any).serial.requestPort();
      addHardwareLog("Porta selecionada. Abrindo a 38400 baud de transmissão standard...");
      await port.open({ baudRate: 38400 });
      
      serialPortRef.current = port;
      const encoder = new TextEncoder();
      const writer = port.writable.getWriter();
      serialWriterRef.current = writer;

      addHardwareLog("USB conectada com sucesso! Iniciando sincronização serial...");
      setConnection('connected');
      setSimulating(false);
      setShowConnectionConfig(false);

      const readLoop = async () => {
        const reader = port.readable.getReader();
        serialReaderRef.current = reader;
        try {
          const decoder = new TextDecoder();
          let buffer = "";
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              const text = decoder.decode(value);
              buffer += text;
              if (buffer.includes("\r") || buffer.includes("\n") || buffer.includes(">")) {
                handleRealObdResponse(buffer);
                buffer = "";
              }
            }
          }
        } catch (e) {
          console.error("Erro na leitura serial:", e);
        } finally {
          reader.releaseLock();
        }
      };
      
      readLoop();

      // Send init commands
      const initCmds = ["ATZ\r", "ATE0\r", "ATH0\r", "ATSP0\r"];
      for (const cmd of initCmds) {
        await writer.write(encoder.encode(cmd));
        await new Promise(resolve => setTimeout(resolve, 250));
      }

      addHardwareLog("✅ Sincronização USB ELM327 efetuada com sucesso!");
      startHardwarePolling();
    } catch (err: any) {
      console.error(err);
      addHardwareLog(`❌ Erro na conexão USB: ${err.message || err.toString()}`);
      setConnection('disconnected');
    }
  };

  // Clean up timers/intervals when unmounting
  useEffect(() => {
    return () => {
      if (obdIntervalRef.current) clearInterval(obdIntervalRef.current);
    };
  }, []);

  // Sensors Data State (Initial Values calibrated for premium presentation)
  const [sensors, setSensors] = useState<SensorValues>({
    rpm: 3200,
    speed: 120,
    coolantTemp: 92,
    oilTemp: 98,
    oilPress: 4.8,
    boost: 0.9,
    afr: 14.7,
    battery: 13.8,
    fuelCons: 11.2,
    fuelConsAvg: 10.8,
    torque: 350,
    power: 320,
    gear: 'D',
    odometer: 14320,
    tripA: 145.2,
    tripB: 28.5,
    tireFL: 32,
    tireFR: 32,
    tireRL: 30,
    tireRR: 30,
    tireTempFL: 38,
    tireTempFR: 38,
    tireTempRL: 36,
    tireTempRR: 36,
    intakeTemp: 32,
    pitch: 2,
    roll: -1,
    gForceX: 0.25,
    gForceY: -0.15,
    airTemp: 24,
  });

  // OBD Diagnostics & AI
  const [activeFaults, setActiveFaults] = useState<DtcFault[]>([FAULTS_DB[0], FAULTS_DB[1]]);
  const [resolvedCodes, setResolvedCodes] = useState<string[]>([]);
  const [obdLogs, setObdLogs] = useState<string[]>([
    '[SYSTEM] Iniciado modulo can_bus...',
    '[OBD] Baudrate estabelecido em 500kbps',
    '[PID] Lendo RPM: 3200 | Velocidade: 120 km/h',
    '[OK] Sem falhas pendentes críticas no motor geral'
  ]);
  const [aiReport, setAiReport] = useState<string>('');
  const [loadingAiReport, setLoadingAiReport] = useState<boolean>(false);
  const [customDtcSearch, setCustomDtcSearch] = useState<string>('');
  const [diagnosedDtc, setDiagnosedDtc] = useState<string>('P0300');

  // Custom Dashboard Widgets Config
  const [customWidgets, setCustomWidgets] = useState<CustomWidget[]>(DEFAULT_WIDGETS);
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);

  // AI Assistant Chat state
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    {
      role: 'assistant',
      content: 'Mecânico Assistente DashX Pro online! 👋 Pergunte-me sobre seu painel digital, calibrações de pistão, sensores de roda ABS, preparação turbo ou como apagar falhas do motor.'
    }
  ]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  // Trip Stats Log
  const [tripLogs, setTripLogs] = useState<TripRecord[]>(TRIPS_HISTORY);

  // GPS Maps Options
  const [mapsProvider, setMapsProvider] = useState<'google' | 'waze' | 'osm'>('google');
  const [mapsLayout, setMapsLayout] = useState<'fullscreen' | 'split' | 'floating'>('split');

  // Camera Settings
  const [cameraPermissionGranted, setCameraPermissionGranted] = useState<boolean>(false);
  const [isRecordingCamera, setIsRecordingCamera] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  // 60FPS simulation loop
  useEffect(() => {
    let animationFrameId: number;
    let localTime = 0;

    const runSimulationStep = () => {
      if (simulating && connection === 'connected') {
        localTime += 0.05;

        // Drive dynamic target variations according to driveMode
        const baseRpmMultiplier = driveMode === 'race' ? 1.5 : driveMode === 'sport' ? 1.2 : 0.8;
        const targetRpm = 1200 + Math.abs(Math.sin(localTime * 1.5) * 5200) * baseRpmMultiplier;
        const targetSpeed = 35 + Math.abs(Math.cos(localTime * 0.8) * 160) * (driveMode === 'race' ? 1.4 : 1.0);
        
        let calculatedGear = 'D';
        if (targetSpeed < 10) calculatedGear = '1';
        else if (targetSpeed < 30) calculatedGear = '2';
        else if (targetSpeed < 60) calculatedGear = '3';
        else if (targetSpeed < 90) calculatedGear = '4';
        else if (targetSpeed < 130) calculatedGear = '5';
        else calculatedGear = '6';

        if (targetRpm > 6500 && Math.sin(localTime) > 0.7) {
          // brief redline effect
          calculatedGear = 'N'; 
        }

        const calculatedBoost = Math.max(0.0, (targetRpm - 2000) / 4000 * 1.6 + Math.sin(localTime * 4) * 0.15);
        const torqueValue = Math.round(150 + (targetRpm / 6000) * 450 * (driveMode === 'race' ? 1.15 : 1));
        const hpValue = Math.round((torqueValue * targetRpm) / 7127);

        // Fluctuate tire pressures, temperatures subtly
        const randomFluct = () => (Math.random() - 0.5) * 0.2;

        setSensors((prev) => {
          const nextRpm = Math.round(targetRpm);
          const nextSpeed = Math.round(targetSpeed);
          const nextBoost = Math.round(calculatedBoost * 100) / 100;
          
          return {
            ...prev,
            rpm: nextRpm,
            speed: nextSpeed,
            gear: calculateGearIndex(nextSpeed, nextRpm),
            boost: nextBoost,
            coolantTemp: Math.round(89 + Math.sin(localTime * 0.2) * 3),
            oilTemp: Math.round(95 + Math.sin(localTime * 0.1) * 4),
            oilPress: Math.round((3.2 + (nextRpm / 3000) * 2.8) * 10) / 10,
            afr: Math.round((14.7 + Math.sin(localTime * 3) * 0.6) * 10) / 10,
            battery: Math.round((13.6 + Math.cos(localTime * 0.5) * 0.25) * 10) / 10,
            fuelCons: Math.round((8.2 + (nextRpm / 2000) * 4.5) * 10) / 10,
            torque: torqueValue,
            power: hpValue,
            tireFL: Math.round((32 + Math.sin(localTime * 0.05) * 0.4) * 10) / 10,
            tireFR: Math.round((32 + Math.cos(localTime * 0.05) * 0.4) * 10) / 10,
            tireRL: Math.round((30 + Math.sin(localTime * 0.04) * 0.3) * 10) / 10,
            tireRR: Math.round((30 + Math.cos(localTime * 0.04) * 0.3) * 10) / 10,
            tireTempFL: Math.round(38 + Math.sin(localTime * 0.05) * 1.5),
            tireTempFR: Math.round(38 + Math.cos(localTime * 0.05) * 1.5),
            tireTempRL: Math.round(36 + Math.sin(localTime * 0.04) * 1.2),
            tireTempRR: Math.round(36 + Math.cos(localTime * 0.04) * 1.2),
            intakeTemp: Math.round(32 + Math.cos(localTime * 0.06) * 2),
            pitch: Math.round(2 + Math.sin(localTime * 0.5) * 3),
            roll: Math.round(-1 + Math.cos(localTime * 0.3) * 4),
            gForceX: Math.round((Math.sin(localTime * 1.5) * 0.75) * 100) / 100,
            gForceY: Math.round((Math.cos(localTime * 1.2) * 0.65) * 100) / 100,
            airTemp: Math.round(24 + Math.sin(localTime * 0.01) * 2),
            odometer: prev.odometer + 0.005,
            tripA: Math.round((prev.tripA + 0.005) * 100) / 100,
            tripB: Math.round((prev.tripB + 0.005) * 100) / 100,
          };
        });

        // Live CAN bus Simulator logs
        if (Math.random() > 0.82) {
          const hexPid = ['010C', '010D', '0105', '0111', '0143', '03'][Math.floor(Math.random() * 6)];
          const byteVal = Math.floor(Math.random() * 255).toString(16).toUpperCase().padStart(2, '0');
          setObdLogs((prev) => [
            `[CAN ${selectedProtocol}] TX: PID 0x${hexPid} | RX: 41 ${hexPid} ${byteVal} ${byteVal}`,
            ...prev.slice(0, 15)
          ]);
        }
      }
      animationFrameId = requestAnimationFrame(runSimulationStep);
    };

    animationFrameId = requestAnimationFrame(runSimulationStep);
    return () => cancelAnimationFrame(animationFrameId);
  }, [simulating, connection, driveMode, selectedProtocol]);

  // Assist gear determination logically
  const calculateGearIndex = (speed: number, rpm: number): string => {
    if (speed < 5) return '1';
    if (speed >= 5 && speed < 25) return '2';
    if (speed >= 25 && speed < 48) return '3';
    if (speed >= 48 && speed < 75) return '4';
    if (speed >= 75 && speed < 110) return '5';
    if (speed >= 110) return '6';
    return 'D';
  };

  // Launch Live WebCam
  const toggleCamera = async () => {
    if (cameraPermissionGranted) {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      }
      setCameraPermissionGranted(false);
      setIsRecordingCamera(false);
    } else {
      setVideoError(null);
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('API getUserMedia não suportada pelo navegador.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setCameraPermissionGranted(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } catch (err: any) {
        console.warn('Câmera física protegida ou indisponível:', err.message || err);
        setVideoError('Acesso à câmera indisponível ou negado nesta janela. Ativando sensor ADAS vetorizado de simulação frontal.');
        setCameraPermissionGranted(false);
      }
    }
  };

  // AI DTC Diagnostic Call to server.ts
  const runAiDiagnostic = async (dtcCode: string) => {
    setLoadingAiReport(true);
    setAiReport('');
    try {
      const response = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dtcCode,
          symptom: 'Luz da injeção acesa constante, falha intermitente na fase fria.',
          carInfo: selectedVehicle
        })
      });
      const data = await response.json();
      if (data.error) {
        setAiReport(`⚠️ Erro: ${data.error}`);
      } else {
        setAiReport(data.text);
      }
    } catch (err: any) {
      console.error(err);
      setAiReport('Ocorreu um erro ao comunicar com a Engine da IA da DashX Pro.');
    } finally {
      setLoadingAiReport(false);
    }
  };

  // AI Assist Chatbot
  const sendMessageToChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatInput('');

    const updatedMessages = [...chatMessages, { role: 'user' as const, content: userMsg }];
    setChatMessages(updatedMessages);
    setChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          history: updatedMessages,
          carInfo: selectedVehicle
        })
      });
      const data = await response.json();
      setChatMessages((prev) => [...prev, { role: 'assistant', content: data.text }]);
    } catch (err) {
      console.error(err);
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Erro ao se conectar ao servidor da Inteligência Artificial. Verifique sua conexão local.' }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Helper theme colors generator
  const getThemeColorClass = (themeId: DashTheme) => {
    const t = THEMES_LIST.find((x) => x.id === themeId);
    return t ? t.primaryColor : '#ef4444';
  };

  const currentThemeObj = THEMES_LIST.find((x) => x.id === currentTheme) || THEMES_LIST[0];

  return (
    <div className="min-h-screen bg-[#020204] text-slate-100 font-sans selection:bg-rose-500 selection:text-white overflow-x-hidden flex flex-col relative">
      
      {/* Background aesthetics simulated Grid */}
      <div className="absolute inset-0 bg-radial-gradient from-transparent to-black pointer-events-none opacity-40 z-0" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/50 to-transparent pointer-events-none z-0" />

      {/* TOP STATUS NAVIGATION BAR / COCKPIT INTERFACE */}
      {displayMode === 'multimedia' && (
        <header id="top-nav-bar" className="relative z-10 border-b border-white/5 bg-slate-950/80 backdrop-filter backdrop-blur-md px-4 py-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center font-display font-black text-xl tracking-tight text-white box-glow-red select-none">
              DX
            </div>
            <div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-display font-extrabold text-lg tracking-wide uppercase bg-gradient-to-r from-white via-indigo-200 to-red-400 bg-clip-text text-transparent">
                  DashX Pro
                </span>
                <span className="text-[9px] uppercase font-bold text-red-500 bg-red-950/80 px-1 border border-red-800/50 rounded">
                  V1.4 PRO
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">{selectedVehicle}</p>
            </div>
          </div>

          {/* Quick Parameters Banner in Header */}
          <div className="hidden lg:flex items-center gap-6 font-mono text-xs text-slate-300">
            <div className="flex items-center gap-2 border-r border-white/5 pr-6">
              <span className="text-slate-500 text-[10px] uppercase">G-FORCE:</span>
              <span className="font-bold text-amber-500">{sensors.gForceX.toFixed(2)}G LAT | {sensors.gForceY.toFixed(2)}G LON</span>
            </div>
            <div className="flex items-center gap-2 border-r border-white/5 pr-6">
              <span className="text-slate-500 text-[10px] uppercase">TURBO:</span>
              <span className="font-bold text-cyan-400">{sensors.boost.toFixed(2)} BAR</span>
            </div>
            <div className="flex items-center gap-2 border-r border-white/5 pr-6">
              <span className="text-slate-500 text-[10px] uppercase">MISTURA:</span>
              <span className={`font-bold ${sensors.afr < 14.2 ? 'text-rose-500' : sensors.afr > 15.2 ? 'text-amber-500' : 'text-emerald-500'}`}>
                {sensors.afr.toFixed(1)} AFR
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 text-[10px] uppercase">PNEUS TPMS:</span>
              <span className="font-bold text-white">FL {sensors.tireFL}psi | FR {sensors.tireFR}psi</span>
            </div>
          </div>

          {/* OBD Protocol status connection controls & Dual Display Switcher */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Dual Screen Control Switcher */}
            <div className="flex bg-slate-900/90 border border-white/5 p-1 rounded-xl">
              <button
                onClick={() => {
                  setDisplayMode('cockpit');
                  setActiveTab('dashboard');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all select-none ${
                  (displayMode as string) === 'cockpit'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-950/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Gauge size={13} />
                <span>Painel Cockpit</span>
              </button>
              <button
                onClick={() => {
                  setDisplayMode('multimedia');
                  if (activeTab === 'dashboard') {
                    setActiveTab('diagnostics'); 
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all select-none ${
                  (displayMode as string) === 'multimedia'
                    ? 'bg-gradient-to-r from-indigo-650 to-blue-600 text-white shadow-lg shadow-indigo-950/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Tv size={13} />
                <span>Central Multimídia</span>
              </button>
            </div>

            {/* Status Indicator */}
            <div className="flex items-center gap-2 bg-slate-900/90 border border-white/5 px-2.5 py-1.5 rounded-lg">
              <div className={`w-2 h-2 rounded-full ${
                connection === 'connected' ? 'bg-emerald-500 animate-pulse' :
                connection === 'connecting' ? 'bg-amber-400 animate-bounce' : 'bg-rose-600'
              }`} />
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-300">
                {connection === 'connected' ? (
                  connectionMode === 'bluetooth' ? 'OBD BT ATIVO' :
                  connectionMode === 'serial' ? 'OBD USB ATIVO' : 'SIMULADOR ATIVO'
                ) : connection === 'connecting' ? 'CONECTANDO...' : 'DESCONECTADO'}
              </span>
            </div>

            <button
              onClick={() => {
                if (connection === 'connected') {
                  stopHardwarePolling();
                } else {
                  setShowConnectionConfig(true);
                }
              }}
              className="p-1 px-2.5 rounded bg-gradient-to-r from-red-650 to-rose-650 hover:from-red-600 hover:to-rose-600 active:scale-95 text-xs font-semibold border border-transparent transition-all text-white shadow-lg shadow-red-955/40"
              title="Conectar / Desconectar OBD2 de Carro Real"
            >
              {connection === 'connected' ? 'Desconectar' : 'Conectar OBD2'}
            </button>
          </div>
        </header>
      )}

      {/* COMPATIBILITY & QUICK NOTIFICATION TOAST */}
      {displayMode === 'multimedia' && (
        <section className="bg-slate-900/40 border-b border-white/5 px-4 py-1.5 text-[11px] text-slate-400 flex items-center justify-between gap-4 font-mono z-10 flex-wrap">
          <div className="flex items-center gap-2">
            <Wifi size={12} className="text-red-500" />
            <span>Protocolo Ativo: <strong>{PROTOCOLS_LIST.find(p => p.id === selectedProtocol)?.name}</strong></span>
            <span className="text-slate-600">|</span>
            <span>Max BaudRate: <strong>{PROTOCOLS_LIST.find(p => p.id === selectedProtocol)?.speed}</strong></span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-rose-400 font-bold">⚠️ {activeFaults.length} DTCs Ativos</span>
            <span className="text-slate-600">|</span>
            <span className="text-cyan-400 font-mono">Bateria: {sensors.battery.toFixed(1)}V</span>
            <span className="text-slate-600">|</span>
            <span className="text-emerald-500">Arrefecimento: {sensors.coolantTemp}°C</span>
          </div>
        </section>
      )}

      {/* CORE FRAMEWORK WORKSPACE */}
      <main className="flex-1 flex flex-col md:flex-row relative z-10 overflow-hidden">
        
        {/* LEFT COMPACT MOBILE/DESKTOP RAIL NAVIGATION PANEL (Visible in Multimedia mode) */}
        {displayMode === 'multimedia' && (
          <nav id="left-rail" className="w-full md:w-56 bg-slate-950/95 border-b md:border-b-0 md:border-r border-white/5 p-3 flex flex-row md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto shrink-0 scrollbar-none z-10 animate-fade-in">
            {/* Back to Cockpit Navigation Button */}
            <button
              onClick={() => {
                setDisplayMode('cockpit');
                setActiveTab('dashboard');
              }}
              className="flex items-center gap-2.5 w-full text-left px-3 py-2.5 bg-gradient-to-r from-red-955/40 to-rose-950/40 hover:from-red-900/40 hover:to-rose-900/40 rounded-lg text-xs font-bold text-red-400 border border-red-800/25 mb-2 transition-all active:scale-[0.98]"
            >
              <Gauge size={16} />
              <span>← Voltar ao Cockpit</span>
            </button>

            <p className="hidden md:block text-[9px] font-mono text-slate-500 tracking-wider font-extrabold uppercase px-2 mb-2">
              Módulos DashX
            </p>
            
            <button
              onClick={() => {
                setDisplayMode('cockpit');
                setActiveTab('dashboard');
              }}
              className={`flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-rose-950/50 text-rose-400 border border-rose-800/30 font-semibold'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Gauge size={16} />
              <span>Cockpit Digital</span>
            </button>

          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'diagnostics'
                ? 'bg-amber-950/50 text-amber-400 border border-amber-800/30 font-semibold'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <AlertTriangle size={16} />
            <span className="flex-1">Scanner DTC</span>
            {activeFaults.length > 0 && (
              <span className="bg-red-600 text-white font-mono font-bold text-[9px] px-1 py-0.5 rounded-full leading-none animate-pulse">
                {activeFaults.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('gps')}
            className={`flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'gps'
                ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/30 font-semibold'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Map size={16} />
            <span>GPS Integrado</span>
          </button>

          <button
            onClick={() => setActiveTab('dashcam')}
            className={`flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'dashcam'
                ? 'bg-blue-950/50 text-blue-400 border border-blue-800/30 font-semibold'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Camera size={16} />
            <span>Dashcam USB</span>
          </button>

          <button
            onClick={() => setActiveTab('assistant')}
            className={`flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'assistant'
                ? 'bg-purple-950/50 text-purple-400 border border-purple-800/30 font-semibold'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Cpu size={16} />
            <span>Co-Piloto Mecânico IA</span>
          </button>

          <button
            onClick={() => setActiveTab('editor')}
            className={`flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'editor'
                ? 'bg-cyan-950/50 text-cyan-400 border border-cyan-800/30 font-semibold'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <PenTool size={16} />
            <span>Editor de Layout</span>
          </button>

          <button
            onClick={() => setActiveTab('trips')}
            className={`flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'trips'
                ? 'bg-slate-900 text-white font-semibold'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Navigation size={16} />
            <span>Histórico Viagens</span>
          </button>

          <div className="hidden md:block border-t border-white/5 my-3" />

          {/* SIMU PANEL QUICK SWITCHES FOR TABLET DEMO */}
          <div className="hidden md:block bg-slate-900/60 p-2.5 rounded-lg text-xs font-mono border border-white/5 mt-auto">
            <div className="flex items-center justify-between text-[10px] text-slate-500 mb-2 uppercase">
              <span>Drive Simulator</span>
              <span className="text-rose-500 font-bold animate-pulse">LIVE</span>
            </div>
            
            <div className="flex gap-1 mb-2">
              <button
                onClick={() => setDriveMode('eco')}
                className={`flex-1 py-1 rounded text-[10px] uppercase font-bold transition-all ${
                  driveMode === 'eco' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-500 hover:text-white'
                }`}
              >
                ECO
              </button>
              <button
                onClick={() => setDriveMode('sport')}
                className={`flex-1 py-1 rounded text-[10px] uppercase font-bold transition-all ${
                  driveMode === 'sport' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-500 hover:text-white'
                }`}
              >
                M Sport
              </button>
              <button
                onClick={() => setDriveMode('race')}
                className={`flex-1 py-1 rounded text-[10px] uppercase font-bold transition-all ${
                  driveMode === 'race' ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-950 text-slate-500 hover:text-white'
                }`}
              >
                Corsa
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 mt-2">
              <span className="text-[10px] text-slate-400">Simulador:</span>
              <button
                onClick={() => setSimulating(!simulating)}
                className="p-1 px-2 text-[9px] rounded font-bold uppercase transition-all bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-1"
              >
                {simulating ? <Pause size={9} /> : <Play size={9} />}
                {simulating ? 'Pausar' : 'Rodar'}
              </button>
            </div>

            <div className="mt-3">
              <label className="text-[10px] text-slate-400 block mb-1">Acelerador Inteligente:</label>
              <input
                type="range"
                min="800"
                max="8500"
                value={sensors.rpm}
                onChange={(e) => {
                  setSimulating(false); // temporary manual takeover
                  setSensors((prev) => ({
                    ...prev,
                    rpm: Number(e.target.value),
                    speed: Math.round(Number(e.target.value) * 0.024),
                    boost: Math.max(0, (Number(e.target.value) - 1500) / 4000),
                    torque: Math.round(150 + (Number(e.target.value) / 8000) * 450),
                    power: Math.round((Number(e.target.value) * 350) / 7127),
                  }));
                }}
                className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-red-500"
              />
              <div className="flex justify-between text-[8px] text-slate-500 mt-0.5">
                <span>800 RPM</span>
                <span className="font-bold text-slate-300">{sensors.rpm} RPM</span>
                <span>8500 RPM</span>
              </div>
            </div>
          </div>
        </nav>
        )}

        {/* WORKSPACE CENTRAL SCREEN DESK */}
        <div className={`flex-1 flex flex-col transition-all ${
          displayMode === 'cockpit'
            ? 'p-0 bg-black overflow-hidden'
            : 'p-4 bg-slate-950/40 scrollbar-thin overflow-y-auto'
        }`}>
          
          {/* TAB 1: COCKPIT / DIGITAL DASHBOARD SCREEN! */}
          {activeTab === 'dashboard' && (
            <div className={displayMode === 'cockpit' ? "flex-1 flex flex-col justify-between h-full min-h-0 bg-black relative p-2 md:p-3 pb-0 animate-fade-in select-none" : "space-y-6 animate-fade-in"}>
              
              {/* Profile Config Header */}
              {displayMode === 'multimedia' && (
                <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-950/80 border border-white/5 p-3 rounded-xl">
                  <div>
                    <h1 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                      <Car size={16} className="text-red-500" />
                      Console Integrado de Cockpits Virtuais
                    </h1>
                    <p className="text-xs text-slate-500">Altere o layout visual nas opções abaixo em tempo real.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <label className="text-[10px] text-slate-400 block font-mono">Simulador de Veículo:</label>
                      <select
                        value={selectedVehicle}
                        onChange={(e) => {
                          setSelectedVehicle(e.target.value);
                          // Trigger simulated specs changes
                          if (e.target.value.includes('Scania')) {
                            setSelectedProtocol('J1939');
                            setCurrentTheme('truck');
                            setSensors(prev => ({ ...prev, rpm: 1200, odometer: 421000, speed: 65, boost: 2.1, coolantTemp: 82, battery: 24.2 }));
                          } else if (e.target.value.includes('Tesla')) {
                            setCurrentTheme('tesla');
                          } else if (e.target.value.includes('Porsche')) {
                            setCurrentTheme('porsche');
                          } else if (e.target.value.includes('CB1000R')) {
                            setCurrentTheme('moto');
                          }
                        }}
                        className="bg-slate-900 text-xs text-white border border-white/10 rounded px-2 py-1 focus:outline-none focus:border-red-500 font-mono"
                      >
                        {COMPAT_VEHICLES.map((vehicle) => (
                          <option key={vehicle} value={vehicle}>
                            {vehicle}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* DYNAMIC SHIFT LIGHT COCKPIT BAR (F1-Style, Always rendering on top parameter if RPM goes high!) */}
              <div className={`${displayMode === 'cockpit' ? 'w-full bg-slate-950 border-b border-white/5 p-1.5 px-3 flex justify-between items-center relative overflow-hidden shrink-0 rounded-lg' : 'w-full bg-slate-900/80 border border-white/5 rounded-xl p-2.5 relative overflow-hidden'}`}>
                {displayMode === 'multimedia' && (
                  <div className="flex justify-between items-center text-[10px] text-slate-500 mb-1.5 font-mono">
                    <span>SISTEMA DE CORTE SHIFT LIGHT RGB</span>
                    <span className={`${sensors.rpm > 6500 ? 'text-red-500 animate-pulse font-extrabold' : 'text-slate-400'}`}>
                      {sensors.rpm > 6500 ? '⚠️ CORTE DE GIRO (REVERT)' : 'LIVRE'}
                    </span>
                  </div>
                )}
                
                {displayMode === 'cockpit' && (
                  <div className="flex items-center gap-2 mr-4 shrink-0 font-mono text-[9px] text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="hidden sm:inline">CONEXÃO:</span>
                    <span className="font-bold text-slate-300">OBD2 OK</span>
                  </div>
                )}

                <div className={`${displayMode === 'cockpit' ? 'flex-1 grid grid-cols-16 gap-1 md:gap-1.5 h-3.5' : 'grid grid-cols-16 gap-1 md:gap-1.5 h-3'}`}>
                  {Array.from({ length: 16 }).map((_, index) => {
                    const stepRpm = 1000 + index * 400;
                    const isActive = sensors.rpm >= stepRpm;
                    let color = 'bg-slate-800';
                    if (isActive) {
                      if (index < 6) color = 'bg-emerald-500 box-glow-green';
                      else if (index < 11) color = 'bg-amber-400';
                      else if (index < 14) color = 'bg-red-500 box-glow-red';
                      else color = 'bg-blue-600 animate-pulse';
                    }
                    return (
                      <div
                        key={index}
                        className={`h-full rounded-sm transition-all duration-75 ${color}`}
                        title={`${stepRpm} RPM`}
                      />
                    );
                  })}
                </div>

                {displayMode === 'cockpit' && (
                  <div className="ml-4 shrink-0 font-mono text-[10px] text-slate-300 font-bold flex gap-2">
                    <span className="text-slate-500">{selectedVehicle.split(' ')[0]}</span>
                    <span className={sensors.rpm > 6500 ? 'text-red-500 animate-pulse' : 'text-slate-200'}>{sensors.rpm} RPM</span>
                  </div>
                )}
              </div>

              {/* MASTER ACTIVE DASHBOARD VISUALIZATIONS ZONE / CATEGORIZED VIEWS */}
              {displayMode === 'cockpit' && cockpitCategory !== 'panel' ? (
                /* HIGH-CONTRAST AUTOMOTIVE CATEGORIES (PERFECT FOR 7" TOUCHSCREENS AT ARM'S LENGTH) */
                <div className="flex-1 min-h-0 w-full overflow-hidden p-2">
                  {cockpitCategory === 'performance' && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 h-full animate-fade-in text-white p-1">
                      {/* Velocidade Gigante */}
                      <div className="bg-slate-900/60 border border-white/5 rounded-2xl flex flex-col items-center justify-center p-3 md:p-5 col-span-2 relative overflow-hidden">
                        <span className="text-slate-400 font-mono text-[10px] md:text-sm uppercase tracking-wider mb-1">Velocidade Atual</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-[100px] md:text-[145px] font-black font-mono leading-none tracking-tighter text-white drop-shadow-[0_0_35px_rgba(255,255,255,0.15)]">
                            {sensors.speed}
                          </span>
                          <span className="text-lg md:text-2xl font-black font-sans text-rose-500 tracking-widest uppercase">KM/H</span>
                        </div>
                        <span className="text-[9px] md:text-[10px] text-emerald-400 font-mono uppercase bg-emerald-950/40 border border-emerald-800/40 px-2.5 py-0.5 rounded-full mt-2">
                          🟢 PROTOCOLO OBD COMPATÍVEL / GPS SEGURO
                        </span>
                      </div>

                      {/* Marcha Gigante */}
                      <div className="bg-slate-900/60 border border-white/5 rounded-2xl flex flex-col items-center justify-center p-3 md:p-5 relative overflow-hidden">
                        <span className="text-slate-400 font-mono text-[10px] md:text-sm uppercase tracking-wider mb-2">Marcha Ativa</span>
                        <span className="text-[85px] md:text-[135px] font-black font-mono leading-none text-red-500 drop-shadow-[0_0_35px_rgba(239,68,68,0.25)] select-none">
                          {sensors.speed === 0 ? 'N' : sensors.speed < 18 ? 'D1' : sensors.speed < 42 ? 'D2' : sensors.speed < 68 ? 'D3' : sensors.speed < 105 ? 'D4' : 'D5'}
                        </span>
                        <span className="text-[9px] md:text-[10px] text-slate-500 font-mono uppercase mt-1">Câmbio Seq.</span>
                      </div>

                      {/* RPM progress */}
                      <div className="bg-slate-900/60 border border-white/5 rounded-2xl p-4 md:p-5 flex flex-col justify-between col-span-2 md:col-span-3">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-mono text-[10px] md:text-sm uppercase tracking-wider">Potência Instantânea e Giro</span>
                          <span className={`text-sm md:text-xl font-bold font-mono ${sensors.rpm > 6500 ? 'text-red-500 animate-pulse font-extrabold' : 'text-amber-500'}`}>
                            {sensors.rpm} RPM
                          </span>
                        </div>
                        
                        <div className="w-full bg-slate-950 border border-white/5 h-6 md:h-9 mt-3 rounded-lg overflow-hidden flex p-1 relative">
                          <div 
                            className="h-full rounded transition-all duration-75 bg-gradient-to-r from-emerald-500 via-amber-400 to-red-500"
                            style={{ width: `${Math.min(100, (sensors.rpm / 8500) * 100)}%` }}
                          />
                          <div className="absolute inset-0 flex justify-between px-3 items-center pointer-events-none text-[9px] font-mono text-white/50">
                            <span>1000</span>
                            <span>3000</span>
                            <span>5000</span>
                            <span>6500 CORTE</span>
                            <span>8000+</span>
                          </div>
                        </div>
                      </div>

                      {/* Potencia e torque box */}
                      <div className="grid grid-cols-2 gap-3 col-span-2 md:col-span-3">
                        <div className="bg-slate-900/60 border border-white/5 p-3 md:p-4 rounded-xl flex flex-col items-center justify-center">
                          <span className="text-slate-500 text-[9px] md:text-[10px] font-mono uppercase leading-none">Potência Estimada</span>
                          <span className="text-xl md:text-3xl font-black font-mono text-indigo-400 mt-1">{sensors.power} <span className="text-xs font-normal text-slate-400">CV</span></span>
                        </div>
                        <div className="bg-slate-900/60 border border-white/5 p-3 md:p-4 rounded-xl flex flex-col items-center justify-center">
                          <span className="text-slate-500 text-[9px] md:text-[10px] font-mono uppercase leading-none">Torque Máximo</span>
                          <span className="text-xl md:text-3xl font-black font-mono text-cyan-400 mt-1">{sensors.torque} <span className="text-xs font-normal text-slate-400">N.m</span></span>
                        </div>
                      </div>
                    </div>
                  )}

                  {cockpitCategory === 'motor' && (
                    <div className="grid grid-cols-2 gap-3 md:gap-4 h-full animate-fade-in text-white p-1">
                      {/* Arrefecimento */}
                      <div className="bg-slate-900/60 border border-white/5 p-3 md:p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
                        <span className="text-slate-400 font-mono text-xs uppercase tracking-wider">Arrefecimento (Coolant)</span>
                        <span className={`text-3xl md:text-6xl font-black font-mono my-2 ${sensors.coolantTemp > 100 ? 'text-red-500 animate-pulse font-extrabold' : 'text-emerald-400'}`}>
                          {sensors.coolantTemp}°C
                        </span>
                        <div className="w-full bg-slate-950 h-2 rounded overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (sensors.coolantTemp / 120) * 100)}%` }} />
                        </div>
                        <span className="text-[9px] text-slate-500 font-mono uppercase mt-2">ALERTA &gt; 105°C - ESTÁVEL</span>
                      </div>

                      {/* Oleo Temp */}
                      <div className="bg-slate-900/60 border border-white/5 p-3 md:p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
                        <span className="text-slate-400 font-mono text-xs uppercase tracking-wider">Temperatura Óleo</span>
                        <span className={`text-3xl md:text-6xl font-black font-mono my-2 ${sensors.oilTemp > 120 ? 'text-red-500 animate-pulse font-extrabold' : 'text-blue-400'}`}>
                          {sensors.oilTemp}°C
                        </span>
                        <div className="w-full bg-slate-950 h-2 rounded overflow-hidden">
                          <div className="h-full bg-blue-500" style={{ width: `${Math.min(100, (sensors.oilTemp / 140) * 100)}%` }} />
                        </div>
                        <span className="text-[9px] text-slate-500 font-mono uppercase mt-2">ALERTA &gt; 125°C</span>
                      </div>

                      {/* Pressao Oleo */}
                      <div className="bg-slate-900/60 border border-white/5 p-3 md:p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
                        <span className="text-slate-400 font-mono text-xs uppercase tracking-wider">Pressão do Óleo</span>
                        <span className="text-3xl md:text-6xl font-black font-mono my-2 text-cyan-400">
                          {sensors.oilPress.toFixed(1)} <span className="text-base md:text-xl">BAR</span>
                        </span>
                        <div className="w-full bg-slate-950 h-2 rounded overflow-hidden">
                          <div className="h-full bg-cyan-500" style={{ width: `${Math.min(100, (sensors.oilPress / 6) * 100)}%` }} />
                        </div>
                        <span className="text-[9px] text-slate-500 font-mono uppercase mt-2">NORMAL: 1.5 - 5.0 BAR</span>
                      </div>

                      {/* Tensao Bateria */}
                      <div className="bg-slate-900/60 border border-white/5 p-3 md:p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
                        <span className="text-slate-400 font-mono text-xs uppercase tracking-wider">Tensão Bateria</span>
                        <span className={`text-3xl md:text-6xl font-black font-mono my-2 ${sensors.battery < 11.5 ? 'text-red-500 animate-pulse' : 'text-yellow-400'}`}>
                          {sensors.battery.toFixed(1)}V
                        </span>
                        <div className="w-full bg-slate-950 h-2 rounded overflow-hidden">
                          <div className="h-full bg-yellow-400" style={{ width: `${Math.min(100, (sensors.battery / 15.5) * 100)}%` }} />
                        </div>
                        <span className="text-[9px] text-slate-500 font-mono uppercase mt-2">SISTEMA ELÉTRICO INTEGRADO</span>
                      </div>
                    </div>
                  )}

                  {cockpitCategory === 'dynamics' && (
                    <div className="grid grid-cols-2 gap-3 md:gap-4 h-full animate-fade-in text-white p-1">
                      {/* Pressão Turbo */}
                      <div className="col-span-2 bg-slate-900/60 border border-white/5 p-4 md:p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400 font-mono text-xs uppercase tracking-wider">Vetor Pressão Turbina</span>
                          <span className="font-mono text-[9px] md:text-xs text-slate-500 uppercase">MAP SENSOR</span>
                        </div>
                        <div className="flex items-baseline gap-2 my-2">
                          <span className="text-5xl md:text-8xl font-black font-mono text-cyan-400 leading-none drop-shadow-[0_0_25px_rgba(34,211,238,0.25)]">
                            {sensors.boost.toFixed(2)}
                          </span>
                          <span className="text-lg md:text-2xl font-bold text-slate-400 font-mono">BAR turbo</span>
                        </div>
                        <div className="grid grid-cols-10 gap-1 mt-1">
                          {Array.from({ length: 10 }).map((_, i) => {
                            const active = sensors.boost >= (i * 0.25);
                            return <div key={i} className={`h-2.5 rounded-sm transition-all duration-75 ${active ? 'bg-cyan-400 shadow-glow-cyan' : 'bg-slate-950'}`} />;
                          })}
                        </div>
                      </div>

                      {/* AFR */}
                      <div className="bg-slate-900/60 border border-white/5 p-3 md:p-5 rounded-2xl flex flex-col justify-between">
                        <span className="text-slate-400 font-mono text-[10px] md:text-xs uppercase tracking-wider">Lambda AFR</span>
                        <span className="text-3xl md:text-5xl font-black font-mono my-2 text-emerald-400">
                          {sensors.afr.toFixed(1)} <span className="text-xs text-slate-400 font-normal">AFR</span>
                        </span>
                        <div className="text-[9px] md:text-[10px] uppercase font-mono py-1 rounded bg-slate-950 text-center text-emerald-500 font-bold border border-emerald-800/40">
                          {sensors.afr < 14.2 ? 'RICH (RICA)' : sensors.afr > 15.2 ? 'LEAN (POBRE)' : 'ESTEQUIOMÉTRICA'}
                        </div>
                      </div>

                      {/* Intake Temp & Consumption */}
                      <div className="bg-slate-900/60 border border-white/5 p-3 md:p-5 rounded-2xl flex flex-col justify-between">
                        <span className="text-slate-400 font-mono text-[10px] md:text-xs uppercase tracking-wider">Admissão & Consumo</span>
                        <div className="space-y-1.5 mt-1 font-mono text-[11px]">
                          <div className="flex justify-between items-center bg-slate-950 p-1 rounded">
                            <span className="text-slate-500">TEMP ADM:</span>
                            <span className="text-indigo-400 font-bold">{sensors.intakeTemp}°C</span>
                          </div>
                          <div className="flex justify-between items-center bg-slate-950 p-1 rounded">
                            <span className="text-slate-500">MÉDIO INST:</span>
                            <span className="text-white font-bold">{(8.4 + (sensors.speed === 0 ? 0 : sensors.speed / 15)).toFixed(1)} km/L</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {cockpitCategory === 'tpms' && (
                    <div className="bg-slate-900/60 border border-white/5 p-3 md:p-5 rounded-2xl h-full flex flex-col justify-between animate-fade-in text-white relative">
                      <span className="text-slate-400 font-mono text-xs uppercase tracking-wider block mb-1">🚗 Monitor de Pressão e Temperatura TPMS</span>
                      
                      <div className="grid grid-cols-2 gap-3 my-1 flex-1 items-center">
                        <div className="border border-white/5 bg-slate-950 p-2 md:p-4 rounded-xl flex flex-col justify-between relative overflow-hidden">
                          <span className="text-[9px] text-slate-500 font-mono uppercase">Dianteiro Esq. (FL)</span>
                          <div className="text-2xl md:text-3xl font-extrabold font-mono text-emerald-400 mt-1">{sensors.tireFL} <span className="text-xs font-normal text-slate-400">PSI</span></div>
                          <span className="text-[9px] font-mono text-slate-400">Temp: {sensors.tireTempFL}°C</span>
                          <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        </div>

                        <div className="border border-white/5 bg-slate-950 p-2 md:p-4 rounded-xl flex flex-col justify-between relative overflow-hidden">
                          <span className="text-[9px] text-slate-500 font-mono uppercase">Dianteiro Dir. (FR)</span>
                          <div className="text-2xl md:text-4xl font-extrabold font-mono text-emerald-400 mt-1">{sensors.tireFR} <span className="text-xs font-normal text-slate-400">PSI</span></div>
                          <span className="text-[9px] font-mono text-slate-400">Temp: {sensors.tireTempFR}°C</span>
                          <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        </div>

                        <div className="border border-white/5 bg-slate-950 p-2 md:p-4 rounded-xl flex flex-col justify-between relative overflow-hidden">
                          <span className="text-[9px] text-slate-500 font-mono uppercase">Traseiro Esq. (RL)</span>
                          <div className="text-2xl md:text-4xl font-extrabold font-mono text-teal-400 mt-1">{sensors.tireRL} <span className="text-xs font-normal text-slate-400">PSI</span></div>
                          <span className="text-[9px] font-mono text-slate-400">Temp: {sensors.tireTempRL}°C</span>
                          <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-teal-500" />
                        </div>

                        <div className="border border-white/5 bg-slate-950 p-2 md:p-4 rounded-xl flex flex-col justify-between relative overflow-hidden">
                          <span className="text-[9px] text-slate-500 font-mono uppercase">Traseiro Dir. (RR)</span>
                          <div className="text-2xl md:text-4xl font-extrabold font-mono text-teal-400 mt-1">{sensors.tireRR} <span className="text-xs font-normal text-slate-400">PSI</span></div>
                          <span className="text-[9px] font-mono text-slate-400">Temp: {sensors.tireTempRR}°C</span>
                          <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-teal-500" />
                        </div>
                      </div>

                      <div className="text-[10px] font-mono text-center text-slate-500 uppercase bg-slate-950 py-1.5 border border-white/5 rounded-lg shrink-0">
                        SISTEMA TPMS ATIVO 60HZ
                      </div>
                    </div>
                  )}

                  {cockpitCategory === 'options' && (
                    <div className="bg-slate-900/60 border border-white/5 p-3 md:p-5 rounded-2xl h-full flex flex-col justify-between animate-fade-in text-white overflow-y-auto">
                      <div>
                        <span className="text-slate-400 font-mono text-xs uppercase tracking-wider block mb-2">⚙️ Ajustes Rápidos do Painel (7")</span>
                        
                        <div className="grid grid-cols-2 gap-3">
                          {/* Car Select */}
                          <div className="bg-slate-950 p-3 rounded-lg border border-white/5">
                            <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Simulação de Veículo</label>
                            <select
                              value={selectedVehicle}
                              onChange={(e) => {
                                setSelectedVehicle(e.target.value);
                                if (e.target.value.includes('Scania')) {
                                  setSelectedProtocol('J1939');
                                  setCurrentTheme('truck');
                                } else if (e.target.value.includes('Tesla')) {
                                  setCurrentTheme('tesla');
                                } else if (e.target.value.includes('Porsche')) {
                                  setCurrentTheme('porsche');
                                } else if (e.target.value.includes('CB1000R')) {
                                  setCurrentTheme('moto');
                                }
                              }}
                              className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white uppercase font-mono focus:outline-none focus:border-red-500"
                            >
                              {COMPAT_VEHICLES.map((vehicle) => (
                                <option key={vehicle} value={vehicle}>{vehicle}</option>
                              ))}
                            </select>
                          </div>

                          {/* Protocol select */}
                          <div className="bg-slate-950 p-3 rounded-lg border border-white/5">
                            <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Protocolo Físico OBD</label>
                            <select
                              value={selectedProtocol}
                              onChange={(e) => setSelectedProtocol(e.target.value as OBDProtocol)}
                              className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white uppercase font-mono focus:outline-none focus:border-red-500"
                            >
                              {PROTOCOLS_LIST.map((p) => (
                                <option key={p.id} value={p.id}>{p.id} - {p.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* OBD controls */}
                        <div className="grid grid-cols-3 gap-2 mt-3 text-[11px]">
                          <button
                            onClick={() => {
                              setConnectionMode('bluetooth');
                              startHardwarePolling();
                            }}
                            className={`p-2 rounded border font-mono font-bold uppercase transition-all ${
                              connection === 'connected' && connectionMode === 'bluetooth'
                                ? 'bg-indigo-650/40 border-indigo-500 text-indigo-400'
                                : 'bg-slate-950 hover:bg-slate-900 border-white/5 text-slate-300'
                            }`}
                          >
                            📡 OBD Bluetooth
                          </button>

                          <button
                            onClick={() => {
                              setConnectionMode('serial');
                              startHardwarePolling();
                            }}
                            className={`p-2 rounded border font-mono font-bold uppercase transition-all ${
                              connection === 'connected' && connectionMode === 'serial'
                                ? 'bg-emerald-650/40 border-emerald-500 text-emerald-400'
                                : 'bg-slate-950 hover:bg-slate-900 border-white/5 text-slate-300'
                            }`}
                          >
                            🔌 Cabo USB OTG
                          </button>

                          <button
                            onClick={() => {
                              stopHardwarePolling();
                            }}
                            className="p-2 bg-red-950/40 border border-red-800/25 rounded text-red-400 font-mono font-bold uppercase hover:bg-red-900/40 transition-all"
                          >
                            ❌ Desconectar
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-white/5 pt-3 mt-3">
                        <span className="text-[9px] font-mono text-slate-500">DASHX PRO INTEGRATION SYSTEM</span>
                        <button
                          onClick={() => {
                            setDisplayMode('multimedia');
                            setActiveTab('diagnostics');
                          }}
                          className="px-4 py-2 rounded-lg bg-gradient-to-r from-red-650 to-rose-600 font-bold text-[10px] uppercase hover:scale-105 active:scale-95 transition-all text-white"
                        >
                          🖥️ Central Multimídia (Sair)
                        </button>
                      </div>
                    </div>
                  )}

                  {cockpitCategory === 'launcher' && (
                    <div className="flex-1 min-h-[400px] h-full overflow-hidden animate-fade-in text-white">
                      <CarLauncher
                        sensors={sensors}
                        connection={connection}
                        connectionMode={connectionMode}
                        selectedVehicle={selectedVehicle}
                        activeFaults={activeFaults}
                        selectedProtocol={selectedProtocol}
                        setActiveTab={setActiveTab}
                        obdLogs={obdLogs}
                        activeApp={activeApp}
                        setActiveApp={setActiveApp}
                      />
                    </div>
                  )}
                </div>
              ) : (
                /* OTHERWISE RENDER THE STANDARD MAIN INSTRUMENT CLUSTER VISUALIZER */
                <div 
                  id="main-visualizer"
                  onMouseDown={startHold}
                  onMouseUp={endHold}
                  onMouseLeave={endHold}
                  onTouchStart={startHold}
                  onTouchEnd={endHold}
                  onTouchCancel={endHold}
                  className={`${
                    displayMode === 'cockpit'
                      ? 'flex-1 w-full border-0 rounded-none relative p-4 overflow-hidden flex flex-col justify-between cursor-pointer select-none'
                      : 'w-full min-h-[380px] rounded-2xl border border-white/10 relative p-6 transition-all overflow-hidden flex flex-col justify-between cursor-pointer select-none active:scale-[0.99]'
                  }`}
                  style={{
                    background: currentThemeObj.bgColor,
                    boxShadow: `inset 0 0 40px ${currentThemeObj.glowColor}20`
                  }}
                >
                  {/* Visual tactile hold feedback */}
                  {isHolding && (
                  <div className="absolute inset-0 bg-black/85 backdrop-blur-sm z-30 flex flex-col items-center justify-center animate-fade-in select-none">
                    <div className="relative w-28 h-28 flex items-center justify-center">
                      <svg className="absolute w-full h-full transform -rotate-90">
                        <circle
                          cx="56"
                          cy="56"
                          r="48"
                          stroke="rgba(255,255,255,0.06)"
                          strokeWidth="6"
                          fill="transparent"
                        />
                        <circle
                          cx="56"
                          cy="56"
                          r="48"
                          stroke="#ef4444"
                          strokeWidth="6"
                          fill="transparent"
                          strokeDasharray="301"
                          strokeDashoffset={301 - (holdProgress / 100) * 301}
                          strokeLinecap="round"
                          className="transition-all duration-75"
                        />
                      </svg>
                      <div className="w-16 h-16 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center">
                        <Layers size={24} className="text-red-500 animate-pulse" />
                      </div>
                    </div>
                    <div className="mt-4 text-center">
                      <h4 className="text-sm font-bold text-white tracking-widest uppercase font-display">Alternando Temas</h4>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">Mantenha pressionado para destravar o seletor</p>
                      <div className="w-32 bg-slate-950 h-1 mt-2 rounded-full overflow-hidden mx-auto border border-white/5">
                        <div className="bg-red-500 h-full transition-all" style={{ width: `${holdProgress}%` }} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Embedded Scanlines for cyber tech dashboard themes */}
                {(currentTheme === 'cyberpunk' || currentTheme === 'gtr' || currentTheme === 'lamborghini') && (
                  <div className="absolute inset-0 scanlines opacity-50 z-0" />
                )}

                {/* Dashboard Creator Flag */}
                <div className="absolute top-3 left-4 flex items-center gap-1.5 text-[9px] font-mono tracking-wider text-slate-400 z-10 bg-black/60 px-2 py-0.5 rounded">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>MODO: {currentThemeObj.name}</span>
                  <span className="text-slate-600">|</span>
                  <span>{currentThemeObj.creator}</span>
                </div>

                <div className="absolute top-3 right-4 flex items-center gap-2 text-xs font-mono text-slate-400 z-10 bg-black/60 px-2.5 py-0.5 rounded">
                  <Clock size={11} className="text-slate-500" />
                  <span>21:15 UTC</span>
                </div>

                {/* DOCK BAR DE APLICATIVOS DO PAINEL (CARPLAY / ANDROID AUTO RAPIDO) */}
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 bg-slate-900/95 border border-white/10 px-3 py-1.5 text-slate-300 rounded-full shadow-lg shadow-black/80 backdrop-blur-md">
                  <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1 hidden md:inline">Apps:</span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setActiveApp('google_maps'); }}
                    className={`p-1.5 rounded-full transition-all group relative cursor-pointer ${activeApp === 'google_maps' ? 'bg-emerald-500 text-white scale-110 shadow-md shadow-emerald-950/50' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
                    title="Google Maps"
                  >
                    <Map size={13} />
                    <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/90 text-[8px] font-mono font-bold text-emerald-400 px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-emerald-800/20">Google Maps</span>
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setActiveApp('waze'); }}
                    className={`p-1.5 rounded-full transition-all group relative cursor-pointer ${activeApp === 'waze' ? 'bg-cyan-500 text-slate-950 scale-110 shadow-md shadow-cyan-950/50' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
                    title="Waze"
                  >
                    <Radio size={13} />
                    <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/90 text-[8px] font-mono font-bold text-cyan-400 px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-cyan-800/20">Waze</span>
                  </button>
                  <div className="w-px h-4 bg-white/10 self-center" />
                  <button 
                    onClick={(e) => { e.stopPropagation(); setActiveApp('spotify'); }}
                    className={`p-1.5 rounded-full transition-all group relative cursor-pointer ${activeApp === 'spotify' ? 'bg-green-500 text-slate-950 scale-110 shadow-md shadow-green-950/50' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
                    title="Spotify"
                  >
                    <Music size={13} />
                    <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/90 text-[8px] font-mono font-bold text-green-400 px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-green-800/20">Spotify</span>
                  </button>
                  {activeApp !== 'none' && (
                    <>
                      <div className="w-px h-4 bg-white/15 self-center" />
                      <button 
                        onClick={(e) => { e.stopPropagation(); setActiveApp('none'); }}
                        className="px-2 py-0.5 rounded bg-red-650 font-mono text-[8px] font-extrabold text-white hover:bg-red-500 transition-all flex items-center gap-1 cursor-pointer"
                        title="Fechar e ver painel principal"
                      >
                        <span>FECHAR CLUSTER</span>
                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                      </button>
                    </>
                  )}
                </div>

                {activeApp !== 'none' ? (
                  <div className="flex-1 w-full h-full min-h-[350px] overflow-hidden mt-12 text-white animate-fade-in relative z-10" onMouseDown={(e) => e.stopPropagation()}>
                    <CarLauncher
                      sensors={sensors}
                      connection={connection}
                      connectionMode={connectionMode}
                      selectedVehicle={selectedVehicle}
                      activeFaults={activeFaults}
                      selectedProtocol={selectedProtocol}
                      setActiveTab={setActiveTab}
                      obdLogs={obdLogs}
                      activeApp={activeApp}
                      setActiveApp={setActiveApp}
                    />
                  </div>
                ) : (
                  <>
                    {/* 1. BMW M DESIGN (Tachômetro Gigante Centralizado) */}
                    {currentTheme === 'bmw' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center flex-1 py-4 z-10 mt-2">
                    {/* Lateral Info */}
                    <div className="space-y-4 text-left font-mono">
                      <div className="bg-slate-900/60 p-3 rounded-lg border border-blue-500/10">
                        <span className="text-[10px] text-blue-400 uppercase">Temperatura Óleo</span>
                        <div className="text-xl font-bold font-display text-white">{sensors.oilTemp}°C</div>
                        <div className="w-full bg-slate-800 h-1 mt-1 rounded-full overflow-hidden">
                          <div className="bg-blue-400 h-full" style={{ width: `${Math.min(100, (sensors.oilTemp / 150) * 100)}%` }} />
                        </div>
                      </div>
                      <div className="bg-slate-900/60 p-3 rounded-lg border border-blue-500/10">
                        <span className="text-[10px] text-blue-400 uppercase">Pressão Óleo</span>
                        <div className="text-xl font-bold font-display text-white">{sensors.oilPress} BAR</div>
                      </div>
                    </div>

                    {/* Central M-Motorsport Tachometer Dial */}
                    <div className="flex flex-col items-center justify-center relative">
                      {/* Round indicator simulation */}
                      <svg className="w-60 h-60" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="40" stroke="#101827" strokeWidth="8" fill="transparent" />
                        {/* RPM Arc */}
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          stroke="#ef4444"
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray="251"
                          strokeDashoffset={251 - (Math.min(8000, sensors.rpm) / 8000) * 188}
                          strokeLinecap="round"
                          transform="rotate(135 50 50)"
                          className="transition-all duration-75"
                        />
                        {/* Text Details in Center */}
                        <g transform="translate(50, 48)">
                          <text x="0" y="[-4]" textAnchor="middle" fill="#94a3b8" fontSize="6" fontFamily="monospace">RPM</text>
                          <text x="0" y="8" textAnchor="middle" fill="#ffffff" fontWeight="bold" fontSize="15" fontFamily="Space Grotesk" className="glow-red">
                            {sensors.rpm}
                          </text>
                        </g>
                      </svg>
                      
                      <div className="absolute bottom-1 bg-black/80 px-4 py-1.5 border border-red-500/20 rounded-md text-center">
                        <div className="text-[10px] text-slate-400 uppercase">Marcha</div>
                        <div className="text-3xl font-extrabold font-display text-red-500 glow-red animate-pulse">{sensors.gear}</div>
                      </div>
                    </div>

                    {/* Right Specs */}
                    <div className="space-y-4 text-right font-mono">
                      <div className="bg-slate-900/60 p-3 rounded-lg border border-red-500/10 text-right">
                        <span className="text-[10px] text-rose-400 uppercase">Velocidade Atual</span>
                        <div className="text-4xl font-extrabold font-display text-white tracking-tight">{sensors.speed} <span className="text-xs">km/h</span></div>
                      </div>
                      <div className="bg-slate-900/60 p-3 rounded-lg border border-red-500/10">
                        <span className="text-[10px] text-rose-400 uppercase">Potência Estimada</span>
                        <div className="text-xl font-bold font-display text-white">{sensors.power} HP</div>
                        <span className="text-[9px] text-slate-500">{sensors.torque} Nm Torque</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. AUDI VIRTUAL COCKPIT (Navegação GPS Central com Minimostradores) */}
                {currentTheme === 'audi' && (
                  <div className="relative flex-1 flex flex-col justify-between py-2 z-10">
                    {/* Simulated Background Navigation */}
                    <div className="absolute inset-0 bg-slate-950/80 rounded-lg overflow-hidden border border-emerald-500/10 flex items-center justify-center opacity-40">
                      <div className="w-full h-full relative" style={{ backgroundImage: `radial-gradient(circle, #10b981 1px, transparent 1px)`, backgroundSize: '16px 16px' }}>
                        <div className="absolute top-1/2 left-1/2 w-4 h-4 bg-emerald-500 rounded-full animate-ping" />
                        <div className="absolute top-1/2 left-1/2 w-3.5 h-3.5 bg-emerald-500 rounded-full border border-white" />
                      </div>
                    </div>

                    {/* HUD Content Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 items-center flex-1 relative z-20">
                      {/* Left circular sub-cluster */}
                      <div className="bg-black/90 p-4 rounded-xl border border-emerald-500/20 max-w-xs space-y-2">
                        <div className="text-[10px] text-emerald-400 uppercase tracking-widest font-mono">TACÔMETRO</div>
                        <div className="text-2xl font-bold font-display text-white">{sensors.rpm} RPM</div>
                        <div className="w-full bg-slate-900 h-2 rounded overflow-hidden">
                          <div className="bg-emerald-500 h-full" style={{ width: `${Math.min(100, (sensors.rpm / 8000) * 100)}%` }} />
                        </div>
                        <div className="text-[9px] text-slate-500 font-mono">LIMITE ESPOS: 7500 RPM</div>
                      </div>

                      {/* Center Map Direction HUD details */}
                      <div className="text-center bg-black/40 p-3 rounded-lg backdrop-blur-md">
                        <NavCompass angle={sensors.roll * 5} />
                        <div className="text-xs font-bold text-white uppercase tracking-widest mt-2">NAVEGAÇÃO ATIVA</div>
                        <p className="text-[10px] text-slate-300 font-mono">RUA DA ARRANCADA ESPORTIVA, 1500m</p>
                      </div>

                      {/* Right circular sub-cluster */}
                      <div className="bg-black/95 p-4 rounded-xl border border-emerald-500/20 text-right space-y-2">
                        <div className="text-[10px] text-emerald-400 uppercase tracking-widest font-mono">VELOCÍMETRO DIGITAL</div>
                        <div className="text-4xl font-extrabold font-display text-white">{sensors.speed} <span className="text-sm">KM/H</span></div>
                        <p className="text-[9px] text-slate-500 font-mono">Marcha Acoplada: D{sensors.gear}</p>
                        <div className="text-[11px] text-emerald-500 font-bold font-mono">Consumo: {sensors.fuelCons} km/L</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. PORSCHE CHRONO (Analógico Esportivo centralizado com cor Amarelo Racing) */}
                {currentTheme === 'porsche' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center flex-1 py-4 z-10">
                    <div className="space-y-4 font-mono text-left bg-black/60 p-4 rounded-xl border border-yellow-500/5">
                      <h3 className="text-xs text-yellow-500 font-bold border-b border-white/5 pb-1">CHRONO METRICS</h3>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Volta Atual:</span>
                        <span className="text-white font-bold">01:42.55</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Melhor Volta:</span>
                        <span className="text-emerald-400 font-bold">01:39.12</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Pressão Turbo:</span>
                        <span className="text-yellow-400 font-bold">{sensors.boost.toFixed(2)} Bar</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center relative">
                      <div className="w-56 h-56 rounded-full border-4 border-yellow-500/30 bg-radial from-slate-900 to-black flex flex-col items-center justify-center p-3 relative">
                        {/* Dynamic rotating needle */}
                        <div
                          className="absolute top-1/2 left-1/2 w-2 h-24 bg-yellow-400 origin-bottom rounded-full transition-transform duration-75"
                          style={{
                            transform: `translate(-50%, -100%) rotate(${-135 + (sensors.rpm / 8000) * 270}deg)`
                          }}
                        />
                        <div className="w-4 h-4 bg-yellow-500 rounded-full border-2 border-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20" />

                        {/* Speed details at lower center of the gauge */}
                        <div className="absolute bottom-8 text-center z-10 bg-black/80 px-2 py-1 rounded">
                          <span className="text-[9px] text-slate-500 block leading-none">RPM</span>
                          <span className="font-bold font-mono text-white text-md tracking-tight leading-none">{sensors.rpm}</span>
                          <div className="text-2xl font-black font-display text-white mt-1 leading-none">{sensors.speed} <span className="text-[10px] font-normal">km/h</span></div>
                        </div>

                        {/* Top redline markers */}
                        <div className="absolute top-2 text-[10px] text-red-500 font-bold tracking-wider">PORSCHE 911</div>
                      </div>
                    </div>

                    <div className="bg-black/60 p-4 rounded-xl border border-yellow-500/5 font-mono space-y-3">
                      <h4 className="text-xs text-yellow-500 font-extrabold uppercase">G-FORCE PLATFORM</h4>
                      {/* Interactive G-Force Matrix Spot */}
                      <GForceChart x={sensors.gForceX} y={sensors.gForceY} />
                      <div className="text-center text-[10px] text-slate-400">Força G Realtime</div>
                    </div>
                  </div>
                )}

                {/* 4. TESLA DYNAMIC WITH TPMS VEHICLE HUD VIEW */}
                {currentTheme === 'tesla' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center flex-1 py-4 z-10">
                    <div className="flex flex-col items-center justify-center">
                      {/* Minimalist speed HUD */}
                      <div className="text-center space-y-[-4px]">
                        <div className="text-6xl font-display font-light text-white tracking-tight">{sensors.speed}</div>
                        <div className="text-[11px] font-mono tracking-widest text-slate-400 uppercase">KM/H</div>
                      </div>

                      <div className="flex items-center gap-2 mt-4 bg-slate-900/80 px-3 py-1 rounded border border-white/5 font-mono text-xs">
                        <span className="text-slate-500">CONSUMO MÉDIO:</span>
                        <span className="text-white font-bold">{sensors.fuelConsAvg} kWh/100km</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 mt-6 w-full max-w-xs font-mono text-[10px] text-center">
                        <div className="bg-slate-900/60 p-2 rounded justify-between">
                          <span className="text-slate-400 block pb-1">BATERIA</span>
                          <strong className="text-emerald-400 text-sm">94%</strong>
                        </div>
                        <div className="bg-slate-900/60 p-2 rounded">
                          <span className="text-slate-400 block pb-1">AUTONOMIA</span>
                          <strong className="text-white text-sm">480km</strong>
                        </div>
                        <div className="bg-slate-900/60 p-2 rounded">
                          <span className="text-slate-400 block pb-1">MARCHA</span>
                          <strong className="text-indigo-400 text-sm">PRND</strong>
                        </div>
                      </div>
                    </div>

                    {/* Right side: 3D-Look Vehicle Wireframe with actual TPMS Tire Pressures */}
                    <div className="border border-white/5 p-4 rounded-xl bg-slate-950/90 relative flex flex-col items-center justify-center">
                      <div className="text-[10px] font-mono uppercase text-slate-500 mb-4 tracking-widest">DIAGRAMA DE PRESSÃO DOS PNEUS TPMS</div>
                      
                      {/* Car wireframe drawing using div */}
                      <div className="w-16 h-36 border border-white/20 rounded-2xl relative bg-slate-900/80 my-2 shadow-[0_0_20px_rgba(255,255,255,0.05)]">
                        {/* Wheels with pressure markers */}
                        <div className="absolute -left-3.5 top-5 w-3 h-8 bg-black border border-white/30 rounded" />
                        <div className="absolute -right-3.5 top-5 w-3 h-8 bg-black border border-white/30 rounded" />
                        <div className="absolute -left-3.5 bottom-5 w-3 h-8 bg-black border border-white/30 rounded" />
                        <div className="absolute -right-3.5 bottom-5 w-3 h-8 bg-black border border-white/30 rounded" />

                        {/* Top Windshield */}
                        <div className="absolute left-2.5 top-10 right-2.5 h-10 border-b border-white/20 rounded-b-lg bg-slate-950/80" />
                        
                        {/* Pressures annotations */}
                        <div className="absolute -left-20 top-6 text-right font-mono text-[10px]">
                          <span className="text-slate-500 block">D. ESQ</span>
                          <strong className="text-white">{sensors.tireFL} psi</strong>
                        </div>
                        <div className="absolute -right-20 top-6 text-left font-mono text-[10px]">
                          <span className="text-slate-500 block">D. DIR</span>
                          <strong className="text-white">{sensors.tireFR} psi</strong>
                        </div>
                        <div className="absolute -left-20 bottom-6 text-right font-mono text-[10px]">
                          <span className="text-slate-500 block">T. ESQ</span>
                          <strong className="text-white">{sensors.tireRL} psi</strong>
                        </div>
                        <div className="absolute -right-20 bottom-6 text-left font-mono text-[10px]">
                          <span className="text-slate-500 block">T. DIR</span>
                          <strong className="text-white">{sensors.tireRR} psi</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. CYBERPUNK NEON (Neon, Glitch details, extreme stylized futuristic design) */}
                {currentTheme === 'cyberpunk' && (
                  <div className="space-y-4 bg-transparent z-10 py-2 flex-1 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <div className="font-mono text-xs text-rose-500 uppercase tracking-widest glow-pink">
                        SYSTEM AT RISK: PEND-FAULTS
                      </div>
                      <div className="text-right font-mono text-[10px] text-cyan-400 uppercase tracking-widest">
                        CONNECTED PORT: 3000 / OVERHEAD
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                      <div className="bg-slate-900/60 p-2.5 border border-cyan-500/20 rounded-lg text-center font-mono">
                        <span className="text-[9px] text-cyan-400 block uppercase">NIGHT_VELOCITY</span>
                        <span className="text-3xl font-extrabold text-white font-display glow-cyan">{sensors.speed}</span>
                        <span className="text-[10px] text-slate-500 block">KM_H_LOK</span>
                      </div>
                      <div className="bg-slate-900/60 p-2.5 border border-rose-500/20 rounded-lg text-center font-mono">
                        <span className="text-[9px] text-rose-400 block uppercase">ENG_REVOLUTION</span>
                        <span className="text-3xl font-extrabold text-white font-display glow-pink">{sensors.rpm}</span>
                        <span className="text-[10px] text-slate-500 block">RAD_LIMIT</span>
                      </div>
                      <div className="bg-slate-900/60 p-2.5 border border-cyan-500/20 rounded-lg text-center font-mono col-span-2">
                        <span className="text-[9px] text-cyan-400 block uppercase">TELEMETRY_STREAM</span>
                        <div className="text-left font-mono text-[9px] text-emerald-400 max-h-16 overflow-hidden">
                          <div>&gt; AFR LIMIT OK ({sensors.afr})</div>
                          <div>&gt; BOOST STABLE ON ({sensors.boost} BAR)</div>
                          <div>&gt; G_FORCE LAT {sensors.gForceX}</div>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-cyan-950/20 border border-cyan-500/20 rounded-xl relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-2 h-full bg-cyan-500" />
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="text-slate-400">SYS CORE STATUS:</span>
                        <span className="font-bold text-cyan-400 animate-pulse uppercase">CYBERNETIC SYNC ON</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. MERCEDES AMG ACTIVE WITH CHROMATIVE RED */}
                {currentTheme === 'mercedes' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center flex-1 py-4 z-10 font-mono">
                    <div className="bg-slate-950/90 p-4 rounded-xl border-l-4 border-red-650 space-y-3">
                      <div className="text-[10px] text-slate-400 uppercase">ENGINE METRICS</div>
                      <div className="flex justify-between">
                        <span>Oil Temp:</span>
                        <strong className="text-white">{sensors.oilTemp}°C</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Coolant:</span>
                        <strong className="text-indigo-400">{sensors.coolantTemp}°C</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Oil Press:</span>
                        <strong className="text-emerald-400">{sensors.oilPress} Bar</strong>
                      </div>
                    </div>

                    <div className="text-center relative">
                      <div className="text-slate-400 text-[10px] tracking-widest uppercase">AMG SPEED PRO</div>
                      <div className="text-7xl font-black font-display text-white italic tracking-tight">{sensors.speed}</div>
                      <div className="text-sm font-semibold tracking-wider text-rose-500 glow-red">GEAR {sensors.gear}</div>
                      
                      <div className="mt-4 flex justify-center gap-1">
                        {Array.from({ length: 8 }).map((_, i) => (
                          <div key={i} className={`w-3 h-1.5 rounded-sm ${i < (sensors.rpm / 1000) ? 'bg-red-600 box-glow-red' : 'bg-slate-800'}`} />
                        ))}
                      </div>
                    </div>

                    <div className="bg-slate-955/90 p-4 rounded-xl border-t border-white/5 space-y-3">
                      <div className="text-[10px] text-slate-400 uppercase text-right">RACE TIMING</div>
                      <div className="flex justify-between text-xs">
                        <span>Gear Ratio:</span>
                        <span className="text-white font-bold">1:{ (1.2 + (sensors.speed / 40)).toFixed(2) }</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span>Avg Cons:</span>
                        <span className="text-emerald-400 font-bold">{sensors.fuelConsAvg} L/100km</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. OFF-ROAD ADVENTURER WITH INCLINOMETER */}
                {currentTheme === 'offroad' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center flex-1 py-4 z-10 font-mono text-center">
                    
                    {/* Clinometer Pitch */}
                    <div className="bg-slate-900/80 p-4 rounded-xl border border-white/5">
                      <h4 className="text-[10px] text-lime-400 uppercase tracking-widest mb-1">INCLINAÇÃO (PITCH)</h4>
                      <div className="relative w-24 h-24 mx-auto my-2 border-2 border-dashed border-lime-500/20 rounded-full flex items-center justify-center">
                        <div
                          className="w-14 h-4 bg-lime-500 rounded-sm transition-transform duration-100"
                          style={{ transform: `rotate(${sensors.pitch}deg)` }}
                        />
                        <div className="absolute bottom-1.5 text-[10px] font-bold text-white">{sensors.pitch}°</div>
                      </div>
                      <p className="text-[9px] text-slate-500">Sensor de Gravidade Ativo</p>
                    </div>

                    {/* Compass Center */}
                    <div className="bg-slate-900/80 p-4 rounded-xl border border-lime-500/20">
                      <h4 className="text-[10px] text-lime-400 uppercase tracking-widest mb-1">BÚSSOLA & ALTITUDE</h4>
                      <div className="text-4xl font-extrabold text-white my-1 font-display">NNE</div>
                      <p className="text-xs text-lime-400 font-bold">Altitude: 742 metros</p>
                      <div className="text-[10px] text-slate-400 mt-2">Lat: 22.9068° S | Lon: 43.1729° W</div>
                    </div>

                    {/* Clinometer Roll */}
                    <div className="bg-slate-900/80 p-4 rounded-xl border border-white/5">
                      <h4 className="text-[10px] text-lime-400 uppercase tracking-widest mb-1">TORÇÃO (ROLL)</h4>
                      <div className="relative w-24 h-24 mx-auto my-2 border-2 border-dashed border-lime-500/20 rounded-full flex items-center justify-center">
                        <div
                          className="w-14 h-4 bg-lime-500 rounded-sm transition-transform duration-100"
                          style={{ transform: `rotate(${sensors.roll}deg)` }}
                        />
                        <div className="absolute bottom-1.5 text-[10px] font-bold text-white">{sensors.roll}°</div>
                      </div>
                      <p className="text-[9px] text-slate-500">Tração 4x4 Integral - Reduzido</p>
                    </div>
                  </div>
                )}

                {/* 8. DRAG RACING CHRONOMETER WITH TREE */}
                {currentTheme === 'drag' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center flex-1 py-4 z-10 font-mono">
                    
                    {/* Drag Tree Stage Lights */}
                    <div className="bg-black/80 p-3 rounded-xl border border-orange-500/10 flex flex-col items-center">
                      <div className="text-[9px] text-slate-400 uppercase tracking-wider mb-2">Árvore de Arrancada</div>
                      
                      {/* Tree stack */}
                      <div className="flex flex-col gap-1.5 bg-slate-950 p-3 rounded border border-white/10 w-24 items-center">
                        {/* Pre-Stage */}
                        <div className="flex gap-2">
                          <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                          <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                        </div>
                        {/* Amber 1 */}
                        <div className="flex gap-2">
                          <div className={`w-3.5 h-3.5 rounded-full ${sensors.rpm > 3000 ? 'bg-amber-500' : 'bg-slate-800'}`} />
                        </div>
                        {/* Amber 2 */}
                        <div className="flex gap-2">
                          <div className={`w-3.5 h-3.5 rounded-full ${sensors.rpm > 4500 ? 'bg-amber-500' : 'bg-slate-800'}`} />
                        </div>
                        {/* Green */}
                        <div className="flex gap-2">
                          <div className={`w-3.5 h-3.5 rounded-full ${sensors.rpm > 6000 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-800'}`} />
                        </div>
                      </div>
                    </div>

                    {/* Central Dashboard Dial */}
                    <div className="text-center">
                      <div className="text-[10px] text-orange-400 tracking-widest uppercase">RACING TELEMETRY</div>
                      <div className="text-6xl font-extrabold text-white mt-1 font-display">{sensors.speed} <span className="text-xs">km/h</span></div>
                      <p className="text-xs text-amber-500 font-bold">RPM Máximo Atingido: 7,100 RPM</p>

                      <div className="grid grid-cols-2 gap-2 mt-4 text-[10px] bg-slate-900/80 p-2 rounded border border-white/5">
                        <div>
                          <span className="text-slate-500 block">0 a 100 km/h:</span>
                          <strong className="text-emerald-400">3.82 seg</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block">400 metros:</span>
                          <strong className="text-emerald-400">11.45 seg</strong>
                        </div>
                      </div>
                    </div>

                    {/* Action telemetry */}
                    <div className="bg-black/80 p-4 rounded-xl border border-white/5 space-y-3">
                      <div className="text-[10px] text-amber-400">G-FORCE PEAK RECORD</div>
                      <div className="text-3xl font-bold font-display text-white">1.89 G</div>
                      <p className="text-[9px] text-slate-500">Mapeamento Dinâmico de Tração Ativa e Controle de Largada.</p>
                    </div>
                  </div>
                )}

                {/* 9. PREMIUM DENTAL LAYOUT MULTIPLEX (Covers all 56 dashboards in high physical fidelity) */}
                {!['bmw', 'audi', 'porsche', 'tesla', 'cyberpunk', 'mercedes', 'offroad', 'drag'].includes(currentTheme) && (
                  <div className="flex-1 flex flex-col justify-between w-full h-full min-h-0 py-2 z-10 animate-fade-in text-white">
                    {/* Choose matching layout family */}
                    {(() => {
                      const layoutFamily = currentThemeObj.layoutFamily || 'grid_dashboard';

                      switch (layoutFamily) {
                        case 'sports_single':
                          return (
                            <div className="flex flex-col md:flex-row items-center justify-around gap-6 flex-1 w-full p-2">
                              {/* CATEGORY 1: MOTOR THERMALS */}
                              <div className="bg-slate-900/80 p-3 rounded-xl border border-white/5 space-y-2.5 shrink-0 w-full md:w-52 text-left font-mono">
                                <div className="text-[10px] text-red-400 font-extrabold tracking-wider uppercase border-b border-white/5 pb-1 flex items-center gap-1">
                                  <Activity size={12} />
                                  DIAG: MOTOR
                                </div>
                                <div>
                                  <label className="text-[8px] text-slate-400 block font-bold">TEMP. MOTOR</label>
                                  <div className="text-xl font-bold font-display text-white">{sensors.coolantTemp}°C</div>
                                  <div className="w-full bg-slate-800 h-1 mt-0.5 rounded-full overflow-hidden">
                                    <div className="bg-red-500 h-full" style={{ width: `${Math.min(100, (sensors.coolantTemp / 140) * 100)}%` }} />
                                  </div>
                                </div>
                                <div>
                                  <label className="text-[8px] text-slate-400 block font-bold">TEMP. ÓLEO</label>
                                  <div className="text-xl font-bold font-display text-white">{sensors.oilTemp}°C</div>
                                </div>
                                <div>
                                  <label className="text-[8px] text-slate-400 block font-bold">PRESSÃO ÓLEO</label>
                                  <div className="text-lg font-bold font-display text-slate-300">{sensors.oilPress.toFixed(1)} BAR</div>
                                </div>
                              </div>

                              {/* TACHOMETER CIRCLE (7-inch large design) */}
                              <div className="flex flex-col items-center justify-center relative select-none">
                                <svg className="w-48 h-48 sm:w-56 sm:h-56 lg:w-64 lg:h-64" viewBox="0 0 100 100">
                                  <circle cx="50" cy="50" r="40" stroke="#111827" strokeWidth="8" fill="transparent" />
                                  {/* RPM Arc */}
                                  <circle
                                    cx="50"
                                    cy="50"
                                    r="40"
                                    stroke={currentThemeObj.primaryColor}
                                    strokeWidth="7"
                                    fill="transparent"
                                    strokeDasharray="188"
                                    strokeDashoffset={188 - (Math.min(8500, sensors.rpm) / 8500) * 188}
                                    strokeLinecap="round"
                                    transform="rotate(135 50 50)"
                                    className="transition-all duration-75"
                                    style={{ filter: `drop-shadow(0 0 6px ${currentThemeObj.glowColor})` }}
                                  />
                                  {/* Internal textual cluster */}
                                  <g transform="translate(50, 48)">
                                    <text x="0" y="-12" textAnchor="middle" fill="#64748b" fontSize="4.5" fontFamily="monospace" fontWeight="bold">VELOCIDADE</text>
                                    <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontWeight="black" fontSize="17" fontFamily="Space Grotesk">
                                      {sensors.speed}
                                    </text>
                                    <text x="0" y="9" textAnchor="middle" fill="#64748b" fontSize="4" fontFamily="monospace">km/h</text>
                                    
                                    <text x="0" y="18" textAnchor="middle" fill={currentThemeObj.primaryColor} fontSize="9" fontWeight="bold" fontFamily="Space Grotesk">
                                      {sensors.rpm > 5500 ? '4' : '3'}
                                    </text>
                                    <text x="0" y="22" textAnchor="middle" fill="#475569" fontSize="3" fontFamily="monospace">MARCHA</text>
                                  </g>
                                </svg>
                                {/* Lightbar visual aid */}
                                <div className="absolute top-1 flex justify-center gap-1.5 w-full">
                                  {Array.from({ length: 8 }).map((_, i) => (
                                    <div
                                      key={i}
                                      className={`w-1.5 h-1.5 rounded-full transition-colors ${sensors.rpm > (2500 + i * 500) ? 'bg-red-500 shadow-md' : 'bg-slate-800'}`}
                                      style={{ boxShadow: sensors.rpm > (2500 + i * 500) ? `0 0 6px ${currentThemeObj.glowColor}` : 'none' }}
                                    />
                                  ))}
                                </div>
                              </div>

                              {/* CATEGORY 2: BOOST & PRESSURE */}
                              <div className="bg-slate-900/80 p-3 rounded-xl border border-white/5 space-y-2.5 shrink-0 w-full md:w-52 text-left font-mono">
                                <div className="text-[10px] text-cyan-400 font-extrabold tracking-wider uppercase border-b border-white/5 pb-1 flex items-center gap-1">
                                  <Gauge size={12} />
                                  DIAG: INDUÇÃO
                                </div>
                                <div>
                                  <label className="text-[8px] text-slate-400 block font-bold">RELAÇÃO AR/COMB (AFR)</label>
                                  <div className="text-xl font-bold font-display text-emerald-400">{sensors.afr.toFixed(2)}</div>
                                </div>
                                <div>
                                  <label className="text-[8px] text-slate-400 block font-bold font-mono">TURBO COMPRESSOR</label>
                                  <div className="text-xl font-bold font-display text-cyan-400">{sensors.boost.toFixed(2)} BAR</div>
                                  <div className="w-full bg-slate-800 h-1 mt-0.5 rounded-full overflow-hidden">
                                    <div className="bg-cyan-400 h-full" style={{ width: `${Math.min(100, (sensors.boost / 3.0) * 100)}%` }} />
                                  </div>
                                </div>
                                <div>
                                  <label className="text-[8px] text-slate-400 block font-bold">CARGA SENSOR BATERIA</label>
                                  <div className="text-lg font-bold font-display text-slate-300">{sensors.battery.toFixed(1)} V</div>
                                </div>
                              </div>
                            </div>
                          );

                        case 'classic_dual':
                          return (
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center flex-1 w-full p-2">
                              {/* ROUND GAUGE 1: RPM */}
                              <div className="md:col-span-4 flex flex-col items-center">
                                <svg className="w-40 h-40 lg:w-48 lg:h-48" viewBox="0 0 100 100">
                                  <circle cx="50" cy="50" r="42" stroke="#111827" strokeWidth="6" fill="transparent" />
                                  <path d="M 17 52 A 34 34 0 1 1 83 52" stroke="#1e293b" strokeWidth="5" fill="none" strokeLinecap="round" />
                                  <path
                                    d="M 17 52 A 34 34 0 1 1 83 52"
                                    stroke={currentThemeObj.primaryColor}
                                    strokeWidth="5"
                                    fill="none"
                                    strokeLinecap="round"
                                    strokeDasharray="108"
                                    strokeDashoffset={108 - (Math.min(8500, sensors.rpm) / 8500) * 108}
                                    className="transition-all duration-75"
                                  />
                                  <g transform="translate(50, 52)">
                                    <text x="0" y="-12" textAnchor="middle" fill="#64748b" fontSize="4.5" fontFamily="monospace">ROTAÇÃO</text>
                                    <text x="0" y="2" textAnchor="middle" fill="#ffffff" fontWeight="black" fontSize="13" fontFamily="Space Grotesk">
                                      {sensors.rpm}
                                    </text>
                                    <text x="0" y="9" textAnchor="middle" fill="#64748b" fontSize="3.5" fontFamily="monospace">RPM</text>
                                  </g>
                                </svg>
                                <span className="text-[9px] text-slate-500 font-mono tracking-wider">TACÔMETRO EXECUTIVE</span>
                              </div>

                              {/* CENTRAL CATEGORIZED CORE INFO */}
                              <div className="md:col-span-4 bg-slate-950/85 p-3.5 rounded-xl border border-white/5 grid grid-cols-2 gap-3.5 text-left font-mono my-2">
                                <div className="col-span-2 text-center text-[10px] text-slate-400 font-extrabold uppercase tracking-widest border-b border-white/5 pb-1">
                                  📋 DIRETÓRIO DE FLUIDOS
                                </div>
                                <div className="space-y-0.5">
                                  <span className="text-[8px] text-slate-500 uppercase block font-bold">TEMP. ÁGUA</span>
                                  <strong className="text-sm text-white block">{sensors.coolantTemp}°C</strong>
                                  <div className="w-12 bg-slate-800 h-1 rounded overflow-hidden">
                                    <div className="bg-orange-500 h-full" style={{ width: `${Math.min(100, (sensors.coolantTemp / 130) * 100)}%` }} />
                                  </div>
                                </div>
                                <div className="space-y-0.5">
                                  <span className="text-[8px] text-slate-500 uppercase block font-bold font-bold">TEMP. ÓLEO</span>
                                  <strong className="text-sm text-white block">{sensors.oilTemp}°C</strong>
                                </div>
                                <div className="space-y-0.5 border-t border-white/5 pt-1">
                                  <span className="text-[8px] text-slate-500 uppercase block font-bold">Pressão Óleo</span>
                                  <strong className="text-sm text-slate-300 block">{sensors.oilPress.toFixed(1)} Bar</strong>
                                </div>
                                <div className="space-y-0.5 border-t border-white/5 pt-1">
                                  <span className="text-[8px] text-slate-500 uppercase block font-bold">RELAÇÃO AFR</span>
                                  <strong className="text-sm text-emerald-400 block">{sensors.afr.toFixed(2)}</strong>
                                </div>
                              </div>

                              {/* ROUND GAUGE 2: SPEEDOMETER */}
                              <div className="md:col-span-4 flex flex-col items-center">
                                <svg className="w-40 h-40 lg:w-48 lg:h-48" viewBox="0 0 100 100">
                                  <circle cx="50" cy="50" r="42" stroke="#111827" strokeWidth="6" fill="transparent" />
                                  <path d="M 17 52 A 34 34 0 1 1 83 52" stroke="#1e293b" strokeWidth="5" fill="none" strokeLinecap="round" />
                                  <path
                                    d="M 17 52 A 34 34 0 1 1 83 52"
                                    stroke={currentThemeObj.primaryColor}
                                    strokeWidth="5"
                                    fill="none"
                                    strokeLinecap="round"
                                    strokeDasharray="108"
                                    strokeDashoffset={108 - (Math.min(260, sensors.speed) / 260) * 108}
                                    className="transition-all duration-75"
                                  />
                                  <g transform="translate(50, 52)">
                                    <text x="0" y="-12" textAnchor="middle" fill="#64748b" fontSize="4.5" fontFamily="monospace">VELOCIDADE</text>
                                    <text x="0" y="2" textAnchor="middle" fill="#ffffff" fontWeight="black" fontSize="15" fontFamily="Space Grotesk">
                                      {sensors.speed}
                                    </text>
                                    <text x="0" y="9" textAnchor="middle" fill="#64748b" fontSize="4.5" fontFamily="monospace">km/h</text>
                                  </g>
                                </svg>
                                <span className="text-[9px] text-slate-500 font-mono tracking-wider">VELOCÍMETRO INTEGRADO</span>
                              </div>
                            </div>
                          );

                        case 'grid_dashboard':
                        default:
                          return (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3.5 items-center flex-1 w-full p-2 font-mono">
                              {/* MODULE 1: ROTATION */}
                              <div className="bg-slate-900/85 p-3 rounded-xl border border-white/5 text-center flex flex-col justify-between hover:border-white/10 transition-colors h-[90px] xl:h-[105px]">
                                <span className="text-[9px] text-slate-400 font-extrabold uppercase block tracking-wider">MOTOR: GIROS</span>
                                <strong className="text-2xl sm:text-3xl font-black text-white block mt-0.5 font-display">{sensors.rpm}</strong>
                                <div className="w-full bg-slate-800 h-1 rounded overflow-hidden">
                                  <div className="bg-red-500 h-full" style={{ width: `${Math.min(100, (sensors.rpm / 8000) * 100)}%` }} />
                                </div>
                              </div>

                              {/* MODULE 2: SPEED */}
                              <div className="bg-slate-900/85 p-3 rounded-xl border border-white/5 text-center flex flex-col justify-between hover:border-white/10 transition-colors h-[90px] xl:h-[105px]">
                                <span className="text-[9px] text-slate-400 font-extrabold uppercase block tracking-wider">ROTA: VELOCIDADE</span>
                                <strong className="text-2xl sm:text-3xl font-black text-white block mt-0.5 font-display">{sensors.speed} <span className="text-xs text-slate-400">km/h</span></strong>
                                <div className="w-full bg-slate-800 h-1 rounded overflow-hidden">
                                  <div className="bg-cyan-500 h-full transition-all" style={{ width: `${Math.min(100, (sensors.speed / 200) * 100)}%` }} />
                                </div>
                              </div>

                              {/* MODULE 3: BOOST */}
                              <div className="bg-slate-900/85 p-3 rounded-xl border border-white/5 text-center flex flex-col justify-between hover:border-white/10 transition-colors h-[90px] xl:h-[105px]">
                                <span className="text-[9px] text-slate-400 font-extrabold uppercase block tracking-wider">INDUCTION: PRESSÃO MAF</span>
                                <strong className="text-2xl sm:text-3xl font-black text-cyan-400 block mt-0.5 font-display">{sensors.boost.toFixed(2)} <span className="text-xs text-slate-500">BAR</span></strong>
                                <div className="w-full bg-slate-800 h-1 rounded overflow-hidden">
                                  <div className="bg-cyan-400 h-full" style={{ width: `${Math.min(100, (sensors.boost / 2.5) * 100)}%` }} />
                                </div>
                              </div>

                              {/* MODULE 4: AFR LAMBDA */}
                              <div className="bg-slate-900/85 p-3 rounded-xl border border-white/5 text-center flex flex-col justify-between hover:border-white/10 transition-colors h-[90px] xl:h-[105px]">
                                <span className="text-[9px] text-slate-400 font-extrabold uppercase block tracking-wider">MISTURA: COMBUSTÃO</span>
                                <strong className="text-2xl sm:text-3xl font-black text-emerald-400 block mt-0.5 font-display">{sensors.afr.toFixed(2)}</strong>
                                <span className="text-[8px] text-slate-500 font-bold uppercase block">SONDA LAMBDA TELEMETRIA</span>
                              </div>

                              {/* MODULE 5: COOLANT WATER */}
                              <div className="bg-slate-900/85 p-3 rounded-xl border border-white/5 text-center flex flex-col justify-between hover:border-white/10 transition-colors h-[90px] xl:h-[105px]">
                                <span className="text-[9px] text-slate-400 font-extrabold uppercase block tracking-wider">FLUIDO: ARREFECIMENTO</span>
                                <strong className="text-2xl sm:text-3xl font-black text-orange-400 block mt-0.5 font-display">{sensors.coolantTemp}°C</strong>
                                <div className="w-full bg-slate-800 h-1 rounded overflow-hidden">
                                  <div className="bg-amber-500 h-full" style={{ width: `${Math.min(100, (sensors.coolantTemp / 120) * 100)}%` }} />
                                </div>
                              </div>

                              {/* MODULE 6: BATTERY SYSTEM */}
                              <div className="bg-slate-900/85 p-3 rounded-xl border border-white/5 text-center flex flex-col justify-between hover:border-white/10 transition-colors h-[90px] xl:h-[105px]">
                                <span className="text-[9px] text-slate-400 font-extrabold uppercase block tracking-wider">ELÉTRICA: ALTERNADOR</span>
                                <strong className="text-2xl sm:text-3xl font-black text-white block mt-0.5 font-display">{sensors.battery.toFixed(1)} <span className="text-xs text-slate-400">VOLTS</span></strong>
                                <span className="text-[8px] text-slate-500 font-bold uppercase block">BATERIA OK: ESTÁVEL</span>
                              </div>
                            </div>
                          );

                        case 'split_map':
                          return (
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center flex-1 w-full p-2 font-mono">
                              {/* MAP CANVAS GRID PRESET */}
                              <div className="md:col-span-7 bg-slate-900/85 border border-white/5 rounded-xl p-3 flex flex-col justify-between overflow-hidden relative min-h-[170px] h-full">
                                <div className="absolute top-2 left-2 bg-black/85 px-2 py-0.5 rounded text-[8px] text-emerald-400 font-bold flex items-center gap-1 z-10 border border-white/5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  MAP GPS DISPATCHER
                                </div>
                                <div className="absolute top-2 right-2 text-[8px] text-slate-500 z-10 font-bold">
                                  LAT: -23.5323 / LON: -46.6378
                                </div>
                                {/* Animated SVG Grid Map simulation */}
                                <div className="flex-1 flex items-center justify-center relative mt-3 bg-slate-950 rounded border border-white/5 overflow-hidden h-28 md:h-36">
                                  <svg className="absolute w-full h-full stroke-slate-800/60 stroke-[1px] fill-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                                    <line x1="20" y1="0" x2="20" y2="100" />
                                    <line x1="50" y1="0" x2="50" y2="100" />
                                    <line x1="80" y1="0" x2="80" y2="100" />
                                    <line x1="0" y1="35" x2="100" y2="35" />
                                    <line x1="0" y1="70" x2="100" y2="70" />
                                    {/* Active Route tracking */}
                                    <path d="M 15 70 Q 30 35, 50 35 T 85 20" stroke={currentThemeObj.primaryColor} strokeWidth="2" className="animate-pulse" />
                                    {/* Moving pointer */}
                                    <polygon points="50,33 48,37 52,37" fill="#ef4444" style={{ transform: `translate(${(sensors.speed / 12)}px, ${-(sensors.rpm / 2200)}px)` }} />
                                  </svg>
                                  <span className="absolute bottom-1.5 left-2 text-[8px] text-slate-300 bg-slate-950/90 px-1.5 py-0.5 rounded font-mono border border-white/5">
                                    ROTA: <strong className="text-yellow-400">SAO PAULO GRU TERMINAL</strong>
                                  </span>
                                </div>
                                <div className="text-[9px] text-slate-400 mt-1.5 text-left flex items-center gap-1.5">
                                  <Car size={10} className="text-red-500" />
                                  <span>Destino aproximado: 1.8 KM (Est. tempo: 6min)</span>
                                </div>
                              </div>

                              {/* SIMPLE HIGH CONTRAST RIGHT SIDE METRICS FOR 7" COCKPITS */}
                              <div className="md:col-span-5 flex flex-col justify-between gap-2 text-left h-full">
                                <div className="bg-slate-900/85 border border-white/5 rounded-xl p-3 flex-1 flex flex-col justify-center">
                                  <span className="text-[9px] text-slate-400 uppercase font-bold">CATEGORIA: ROTA SPEED</span>
                                  <div className="text-3xl font-black text-white font-display mt-0.5">{sensors.speed} <span className="text-xs text-slate-400 font-mono">km/h</span></div>
                                  <div className="w-full bg-slate-800 h-1 mt-1 rounded-full overflow-hidden">
                                    <div className="bg-cyan-400 h-full transition-all" style={{ width: `${Math.min(100, (sensors.speed / 200) * 100)}%` }} />
                                  </div>
                                </div>

                                <div className="bg-slate-900/85 border border-white/5 rounded-xl p-3 flex-1 flex flex-col justify-center">
                                  <span className="text-[9px] text-slate-400 uppercase font-bold">CATEGORIA: MOTOR GIROS</span>
                                  <div className="text-2xl font-black text-white font-display mt-0.5">{sensors.rpm} <span className="text-xs text-slate-400 font-mono">RPM</span></div>
                                  <div className="w-full bg-slate-800 h-1 mt-1 rounded-full overflow-hidden">
                                    <div className="bg-emerald-400 h-full transition-all" style={{ width: `${Math.min(100, (sensors.rpm / 8000) * 100)}%` }} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );

                        case 'f1_telemetry':
                          return (
                            <div className="flex flex-col items-center justify-between flex-1 w-full p-2 font-mono select-none">
                              {/* Horizontal shift strip */}
                              <div className="flex justify-between items-center gap-1 w-full bg-slate-950 p-1 rounded border border-white/10 my-1 shrink-0">
                                {Array.from({ length: 15 }).map((_, i) => {
                                  const triggerRpm = 1000 + i * 450;
                                  const lit = sensors.rpm > triggerRpm;
                                  let color = 'bg-slate-800';
                                  if (lit) {
                                    if (i < 5) color = 'bg-emerald-500 shadow-md';
                                    else if (i < 10) color = 'bg-amber-400 shadow-md';
                                    else color = 'bg-red-500 animate-pulse shadow-md';
                                  }
                                  return (
                                    <div key={i} className={`flex-1 h-2 rounded transition-all ${color}`} />
                                  );
                                })}
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center flex-1 w-full my-1">
                                {/* COLUMN 1: DRS, TELEMETRY */}
                                <div className="md:col-span-3 bg-slate-900/85 p-3 rounded-xl border border-white/5 text-left flex flex-col justify-between h-full min-h-[90px]">
                                  <div className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">DRS STATUS LOG</div>
                                  <div className="text-center py-2.5">
                                    {sensors.rpm > 5000 ? (
                                      <span className="bg-pink-600 text-white font-bold text-[10px] sm:text-xs px-2.5 py-1 rounded animate-pulse shadow-md tracking-wider">
                                        DRS ACTIVE
                                      </span>
                                    ) : (
                                      <span className="bg-slate-950 text-slate-500 font-bold text-[10px] sm:text-xs px-2.5 py-1 rounded tracking-wider">
                                        DRS STANDBY
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[8px] text-slate-400 text-center uppercase">ERS POWER DYNAMIC</div>
                                </div>

                                {/* COLUMN 2: MASSIVE CENTRAL GEAR */}
                                <div className="md:col-span-6 bg-black/40 border border-white/5 rounded-2xl p-3 flex items-center justify-around h-full">
                                  <div className="text-center">
                                    <span className="text-[8px] text-slate-500 uppercase block">GEAR</span>
                                    <strong className="text-6xl sm:text-7xl font-black block font-display leading-none text-white glow-emerald">{sensors.rpm > 5500 ? '4' : '3'}</strong>
                                  </div>
                                  <div className="text-left space-y-1">
                                    <div>
                                      <span className="text-[8px] text-slate-500 block">SPEED</span>
                                      <strong className="text-2xl sm:text-3xl font-black text-slate-200 block font-display">{sensors.speed} <span className="text-xs">KM/H</span></strong>
                                    </div>
                                    <div>
                                      <span className="text-[8px] text-slate-500 block font-mono">ENGINE RPM</span>
                                      <strong className="text-lg font-black text-slate-300 block font-display">{sensors.rpm}</strong>
                                    </div>
                                  </div>
                                </div>

                                {/* COLUMN 3: TEMPERATURE DIAGS */}
                                <div className="md:col-span-3 bg-slate-900/85 p-3 rounded-xl border border-white/5 text-left flex flex-col justify-between h-full min-h-[90px]">
                                  <div className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">DIAG: THERMALS</div>
                                  <div className="space-y-1 py-1 text-xs">
                                    <div className="flex justify-between">
                                      <span className="text-slate-400">ENGINE:</span>
                                      <strong className="text-white">{sensors.coolantTemp}°C</strong>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-slate-400">OIL:</span>
                                      <strong className="text-white">{sensors.oilTemp}°C</strong>
                                    </div>
                                  </div>
                                  <div className="text-[8px] text-emerald-400 text-center uppercase tracking-widest font-bold">KERS: EXCELLENT</div>
                                </div>
                              </div>
                            </div>
                          );

                        case 'futuristic':
                          return (
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center flex-1 w-full p-2 font-mono">
                              {/* 3D G-FORCE RADAR CROSSHAIR GAUGE (7cols) */}
                              <div className="md:col-span-7 bg-slate-950/95 border border-[#3b82f6]/20 rounded-xl p-3 flex flex-col justify-between relative min-h-[160px] h-full shadow-[0_0_15px_rgba(59,130,246,0.08)]">
                                <span className="absolute top-2 left-2 bg-slate-900 text-cyan-400 text-[8px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 border border-[#06b6d4]/10">
                                  <Terminal size={9} />
                                  MATRIX RADAR HUD V3.9
                                </span>
                                {/* Central sonar circle crosshair */}
                                <div className="flex-1 flex items-center justify-center relative my-2 h-26">
                                  <div className="absolute w-24 h-24 rounded-full border border-cyan-500/20 flex items-center justify-center animate-pulse">
                                    <div className="w-16 h-16 rounded-full border border-cyan-500/10 flex items-center justify-center">
                                      <div className="w-8 h-8 rounded-full border border-cyan-500/5" />
                                    </div>
                                  </div>
                                  {/* Coordinate lines */}
                                  <div className="absolute w-28 h-px bg-cyan-500/20" />
                                  <div className="absolute h-28 w-px bg-cyan-500/20" />
                                  {/* Sweeping radar hand */}
                                  <div className="absolute w-12 h-0.5 bg-gradient-to-r from-cyan-400 to-transparent transform origin-left animate-spin" style={{ left: '50%' }} />
                                  {/* Point G-Force placement */}
                                  <div
                                    className="absolute w-2 h-2 rounded-full bg-red-400 shadow-[0_0_8px_#ef4444] animate-pulse"
                                    style={{
                                      left: `calc(50% + ${sensors.gForceX * 30}px - 4px)`,
                                      top: `calc(50% + ${sensors.gForceY * 30}px - 4px)`
                                    }}
                                  />
                                </div>
                                <div className="text-[8px] text-slate-500 text-center select-none">
                                  G-FORCE PEAK: <strong className="text-white">{(sensors.gForcePeak || 1.15).toFixed(2)} G</strong> | VECTOR COORDINATES ACTIVE
                                </div>
                              </div>

                              {/* SHARP DIGITAL CATEGORIES SENSORS (5cols) */}
                              <div className="md:col-span-5 flex flex-col justify-between gap-2.5 h-full">
                                <div className="bg-slate-950/90 border border-pink-500/10 rounded-xl p-3 flex-1 flex flex-col justify-center text-left">
                                  <span className="text-[8px] text-pink-400 uppercase font-extrabold tracking-wider">CYBER SPEED SELECTOR</span>
                                  <div className="text-3xl font-black text-white font-display mt-0.5 leading-none">{sensors.speed} <span className="text-[10px] text-slate-500">KM/H</span></div>
                                  <span className="text-[8px] text-slate-500 block uppercase font-mono mt-1">QUANTUM SPEED CONVERSION OK</span>
                                </div>

                                <div className="bg-slate-950/90 border border-purple-500/10 rounded-xl p-3 flex-1 flex flex-col justify-center text-left">
                                  <span className="text-[8px] text-purple-400 uppercase font-extrabold tracking-wider">ROTAÇÃO DE COBRANÇA</span>
                                  <div className="text-2xl font-black text-white font-display mt-0.5 leading-none">{sensors.rpm} <span className="text-[10px] text-[#8b5cf6]">RPM</span></div>
                                  <div className="w-full bg-slate-900 h-1 mt-1 rounded overflow-hidden">
                                    <div className="bg-purple-500 h-full" style={{ width: `${Math.min(100, (sensors.rpm / 8500) * 100)}%` }} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );

                        case 'heavy_duty':
                          return (
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center flex-1 w-full p-2 font-mono text-emerald-400">
                              {/* INDUSTRIAL CONTROLS MONITOR (8cols) */}
                              <div className="md:col-span-8 bg-black border-2 border-emerald-900/60 p-4 rounded-xl flex flex-col justify-between min-h-[175px] text-left shadow-[inset_0_0_20px_rgba(16,185,129,0.05)]">
                                <div className="text-[10px] font-black uppercase tracking-widest border-b border-emerald-900/60 pb-1 flex justify-between items-center">
                                  <span>CONSOLE J1939 HEAVY DUTY</span>
                                  <span className="text-slate-500 text-[8px]">ENGINE STATUS: ACTIVE</span>
                                </div>
                                <div className="grid grid-cols-2 gap-3 py-2 text-xs">
                                  <div>
                                    <span className="text-emerald-600 block text-[9px] uppercase font-bold">HORAS DE OPERAÇÃO:</span>
                                    <strong className="text-lg text-emerald-300 font-display font-black">2,415.8 H</strong>
                                  </div>
                                  <div>
                                    <span className="text-emerald-600 block text-[9px] uppercase font-bold">FLUIDO DIESEL (ARLA32):</span>
                                    <strong className="text-lg text-emerald-300 font-display font-black">82.4 %</strong>
                                    <div className="w-24 bg-emerald-950/80 h-1 rounded mt-0.5 overflow-hidden border border-emerald-900">
                                      <div className="bg-emerald-400 h-full" style={{ width: '82%' }} />
                                    </div>
                                  </div>
                                  <div className="border-t border-emerald-950/80 pt-1">
                                    <span className="text-emerald-600 block text-[9px] uppercase font-bold">PNEUMÁTICA EIXO FR:</span>
                                    <strong className="text-sm text-emerald-300">8.42 BAR</strong>
                                  </div>
                                  <div className="border-t border-emerald-950/80 pt-1">
                                    <span className="text-emerald-600 block text-[9px] uppercase font-bold">PNEUMÁTICA TRAS:</span>
                                    <strong className="text-sm text-emerald-300">8.95 BAR</strong>
                                  </div>
                                </div>
                                <div className="text-[9px] text-slate-500 uppercase">LIMITADORES DE TORQUE ATIVO E FREIO MOTOR AUTOMÁTICO COMPLETO</div>
                              </div>

                              {/* MASSIVE SPEEDS AND RPMS (4cols) */}
                              <div className="md:col-span-4 flex flex-col gap-2 h-full justify-between">
                                <div className="bg-black border border-emerald-900/40 p-3 rounded-lg text-left">
                                  <span className="text-[8px] text-emerald-600 uppercase block font-bold">VELOCIDADE DE DESLOCAMENTO</span>
                                  <strong className="text-3xl font-black block font-display mt-0.5">{sensors.speed} <span className="text-xs">km/h</span></strong>
                                </div>
                                <div className="bg-black border border-emerald-900/40 p-3 rounded-lg text-left">
                                  <span className="text-[8px] text-emerald-600 uppercase block font-bold font-bold">MOTOR: CARGA E GIROS</span>
                                  <strong className="text-2xl font-black block font-display mt-0.5">{sensors.rpm} <span className="text-xs">RPM</span></strong>
                                </div>
                              </div>
                            </div>
                          );

                        case 'drifter_chrono':
                          return (
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center flex-1 w-full p-1.5 select-none font-mono">
                              {/* 4 TIRE CORNER HEAT READOUT (7cols) */}
                              <div className="md:col-span-7 bg-slate-900/80 border border-white/5 rounded-xl p-3 flex flex-col justify-between min-h-[170px] h-full">
                                <div className="text-[9px] text-amber-500 font-black uppercase tracking-wider flex justify-between">
                                  <span>MONITOR DE TEMPERATURA DE PNEUS TPMS</span>
                                  <span>DIFERENCIAL ACT</span>
                                </div>
                                {/* Cars layout block for tires */}
                                <div className="flex-1 flex items-center justify-center relative py-1">
                                  {/* Simple vertical blueprint of vehicle */}
                                  <div className="w-10 h-20 bg-slate-950 rounded border border-white/10 relative">
                                    {/* Tires inside blueprint */}
                                    <div className="absolute -top-1.5 -left-4 w-3.5 h-6 rounded bg-slate-800 border border-white/20 flex flex-col justify-center items-center">
                                      <span className="text-[7px] font-bold text-white leading-none">FL</span>
                                      <span className="text-[6px] text-amber-400 font-bold leading-none">{sensors.tireTempFL}°</span>
                                    </div>
                                    <div className="absolute -top-1.5 -right-4 w-3.5 h-6 rounded bg-slate-800 border border-white/20 flex flex-col justify-center items-center">
                                      <span className="text-[7px] font-bold text-white leading-none">FR</span>
                                      <span className="text-[6px] text-amber-400 font-bold leading-none">{sensors.tireTempFR}°</span>
                                    </div>
                                    <div className="absolute -bottom-1.5 -left-4 w-3.5 h-6 rounded bg-slate-800 border border-white/20 flex flex-col justify-center items-center">
                                      <span className="text-[7px] font-bold text-white leading-none">RL</span>
                                      <span className="text-[6px] text-amber-400 font-bold leading-none">{sensors.tireTempRL}°</span>
                                    </div>
                                    <div className="absolute -bottom-1.5 -right-4 w-3.5 h-6 rounded bg-slate-800 border border-white/20 flex flex-col justify-center items-center">
                                      <span className="text-[7px] font-bold text-white leading-none">RR</span>
                                      <span className="text-[6px] text-amber-400 font-bold leading-none">{sensors.tireTempRR}°</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-[8px] text-slate-400 uppercase text-center border-t border-white/5 pt-1">
                                  <span>Pressão média: <strong className="text-white">31 PSI</strong></span>
                                  <span>Grip Status: <strong className="text-emerald-400 animate-pulse">OPTIMAL RACE HEAT</strong></span>
                                </div>
                              </div>

                              {/* DRIFT DRIFT SPEED & RPM (5cols) */}
                              <div className="md:col-span-5 flex flex-col gap-2 h-full justify-between">
                                <div className="bg-slate-900/80 border border-white/5 rounded-xl p-3 text-left">
                                  <span className="text-[8px] text-slate-500 uppercase block font-bold">VELOCIDADE DRIFT COMPENSADA</span>
                                  <strong className="text-3xl font-black block font-display text-white">{sensors.speed} <span className="text-xs">km/h</span></strong>
                                </div>
                                <div className="bg-slate-900/80 border border-white/5 rounded-xl p-3 text-left">
                                  <span className="text-[8px] text-slate-500 uppercase block font-bold">LIMITE GIROS MOTOR</span>
                                  <strong className="text-2xl font-black block font-display text-white">{sensors.rpm} <span className="text-xs">RPM</span></strong>
                                </div>
                              </div>
                            </div>
                          );

                        case 'vintage_classic':
                          return (
                            <div className="flex flex-col md:flex-row items-center justify-around gap-4 flex-1 w-full p-2">
                              {/* VINTAGE DIAL 1 */}
                              <div className="flex flex-col items-center">
                                <svg className="w-36 h-36 lg:w-44 lg:h-44" viewBox="0 0 100 100">
                                  <circle cx="50" cy="50" r="42" stroke="#451a03" strokeWidth="4" fill="transparent" />
                                  <circle cx="50" cy="50" r="38" stroke="#f59e0b" strokeWidth="1" strokeDasharray="3, 3" fill="transparent" />
                                  {/* Mechanical hand rotating */}
                                  <g transform={`rotate(${-115 + (Math.min(8000, sensors.rpm) / 8000) * 230} 50 50)`}>
                                    <line x1="50" y1="50" x2="50" y2="15" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                                    <circle cx="50" cy="50" r="4" fill="#ef4444" />
                                  </g>
                                  <g transform="translate(50, 72)">
                                    <text x="0" y="0" textAnchor="middle" fill="#d97706" fontSize="5" fontFamily="serif" fontWeight="bold">ROTATIONS</text>
                                    <text x="0" y="8.5" textAnchor="middle" fill="#ffffff" fontWeight="bold" fontSize="7" fontFamily="monospace">
                                      {sensors.rpm} RPM
                                    </text>
                                  </g>
                                </svg>
                                <span className="text-[8px] text-amber-600/80 font-serif uppercase tracking-widest">TACÔMETRO DETROIT V8</span>
                              </div>

                              {/* DECORATIVE CORE STAT PANEL */}
                              <div className="bg-amber-950/20 border border-amber-900/30 p-4 rounded-xl max-w-xs flex-1 text-left font-serif text-amber-100">
                                <div className="text-xs text-center border-b border-amber-900/40 pb-1 uppercase tracking-widest font-bold">
                                  ⚙️ MOSTRADORES AUXILIARES 1965
                                </div>
                                <div className="grid grid-cols-2 gap-4 pt-3.5 text-xs">
                                  <div>
                                    <span className="text-amber-500 block text-[9px] uppercase font-bold">Combustível:</span>
                                    <strong className="text-sm font-bold">92% FULL</strong>
                                  </div>
                                  <div>
                                    <span className="text-amber-500 block text-[9px] uppercase font-bold">MÁQUINA PRESS:</span>
                                    <strong className="text-sm font-bold">78 LBS/IN</strong>
                                  </div>
                                  <div className="pt-2 border-t border-amber-900/20">
                                    <span className="text-amber-500 block text-[9px] uppercase font-bold">ODÔMETRO:</span>
                                    <strong className="text-xs font-mono font-bold">{Math.floor(sensors.odometer).toLocaleString()} KM</strong>
                                  </div>
                                  <div className="pt-2 border-t border-amber-900/20">
                                    <span className="text-amber-500 block text-[9px] uppercase font-bold">COOL TEMP:</span>
                                    <strong className="text-sm font-bold">{sensors.coolantTemp}°C</strong>
                                  </div>
                                </div>
                              </div>

                              {/* VINTAGE DIAL 2 */}
                              <div className="flex flex-col items-center">
                                <svg className="w-36 h-36 lg:w-44 lg:h-44" viewBox="0 0 100 100">
                                  <circle cx="50" cy="50" r="42" stroke="#451a03" strokeWidth="4" fill="transparent" />
                                  <circle cx="50" cy="50" r="38" stroke="#f59e0b" strokeWidth="1" strokeDasharray="3, 3" fill="transparent" />
                                  {/* Mechanical hand rotating */}
                                  <g transform={`rotate(${-115 + (Math.min(220, sensors.speed) / 220) * 230} 50 50)`}>
                                    <line x1="50" y1="50" x2="50" y2="15" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                                    <circle cx="50" cy="50" r="4" fill="#ef4444" />
                                  </g>
                                  <g transform="translate(50, 72)">
                                    <text x="0" y="0" textAnchor="middle" fill="#d97706" fontSize="5" fontFamily="serif" fontWeight="bold">SPD CHRONO</text>
                                    <text x="0" y="8.5" textAnchor="middle" fill="#ffffff" fontWeight="bold" fontSize="7.5" fontFamily="monospace">
                                      {sensors.speed} km/h
                                    </text>
                                  </g>
                                </svg>
                                <span className="text-[8px] text-amber-600/80 font-serif uppercase tracking-widest">VELOCÍMETRO MECÂNICO</span>
                              </div>
                            </div>
                          );

                        case 'minimal_ev':
                          return (
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center flex-1 w-full p-2 font-mono">
                              {/* EV COMPANION VEHICLE BLUEPRINT MODEL (7cols) */}
                              <div className="md:col-span-7 bg-slate-900/60 border border-white/5 rounded-xl p-3.5 flex flex-col justify-between min-h-[170px] h-full text-left">
                                <span className="text-[9px] text-[#10b981] font-bold block uppercase tracking-wider">ECO PILOT ECOSYSTEM</span>
                                <div className="flex-1 flex items-center justify-around py-1">
                                  {/* Sleek icon / wireframe illustration of EV Chassis */}
                                  <div className="w-36 h-12 bg-emerald-900/5 rounded-full border border-emerald-500/15 flex items-center justify-around relative px-3">
                                    <span className="text-[8px] text-[#10b981] font-bold uppercase animate-pulse">AUTOPILOT ARMED</span>
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                                    <span className="text-[8px] text-slate-500">RANGE STABLE</span>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-[8px] text-slate-400 text-center uppercase border-t border-white/5 pt-1.5">
                                  <span>Autonomia estimada: <strong className="text-[#10b981]">382 KM</strong></span>
                                  <span>BATTERY CORE CHARGE: <strong className="text-[#10b981]">89.2%</strong></span>
                                </div>
                              </div>

                              {/* NUMERIC INTEGRATION FOR EV GAUGE (5cols) */}
                              <div className="md:col-span-5 flex flex-col gap-2.5 h-full justify-between">
                                <div className="bg-slate-900/60 border border-white/5 rounded-xl p-3 flex-1 flex flex-col justify-center text-left">
                                  <span className="text-[8px] text-slate-500 block uppercase font-bold">DIGITAL VELOCIDADE</span>
                                  <strong className="text-3xl font-black block font-display text-white leading-none mt-0.5">{sensors.speed} <span className="text-xs">km/h</span></strong>
                                </div>
                                <div className="bg-slate-900/60 border border-white/5 rounded-xl p-3 flex-1 flex flex-col justify-center text-left">
                                  <span className="text-[8px] text-slate-500 block uppercase font-bold">BATERIA PRINCIPAL VOLTS</span>
                                  <strong className="text-2xl font-black block font-display text-[#10b981] leading-none mt-0.5">{sensors.battery.toFixed(1)} <span className="text-xs">VOLTS</span></strong>
                                </div>
                              </div>
                            </div>
                          );
                      }
                    })()}
                  </div>
                )}
                  </>
                )}

                {/* Dashboard bottom control bars */}
                <div className="flex items-center justify-between z-10 border-t border-white/5 pt-3 mt-3 text-[10px] text-slate-500 font-mono">
                  <div className="flex gap-4">
                    <span>ODÔMETRO: <strong>{Math.floor(sensors.odometer).toLocaleString()} KM</strong></span>
                    <span>TRIP A: <strong className="text-slate-300">{sensors.tripA.toFixed(1)} KM</strong></span>
                    <span>TRIP B: <strong className="text-slate-300">{sensors.tripB.toFixed(1)} KM</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>CAN-BUS LINKING COMPLETED AT 60 FPS</span>
                  </div>
                </div>
              </div>
              )}

              {/* OVER VIEW OF THE 20 ACCESSIBLE DASHBOARD THEMES IN ONE SELECTABLE GRID */}
              {displayMode === 'multimedia' ? (
                <div>
                  <h2 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-3">
                    SELECIONE ENTRE MAIS DE 20 TEMAS ESPORTIVOS EXCLUSIVOS:
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5">
                    {THEMES_LIST.map((theme) => {
                      const isSelected = currentTheme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          id={`theme-btn-${theme.id}`}
                          onClick={() => setCurrentTheme(theme.id)}
                          className={`p-3.5 rounded-xl border transition-all text-left relative flex flex-col justify-between overflow-hidden cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 border-red-500/50 scale-[1.02] box-glow-red'
                              : 'bg-slate-950/70 hover:bg-slate-900 border-white/5'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-extrabold text-slate-200 block">{theme.name}</span>
                            <div className="w-5 h-5 rounded-full bg-slate-900 flex items-center justify-center text-rose-500">
                              <Zap size={11} />
                            </div>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-snug line-clamp-2">{theme.style}</p>
                          
                          {isSelected && (
                            <div className="absolute top-0 right-0 w-1.5 h-full bg-gradient-to-b from-red-500 to-rose-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-2 text-slate-500 font-mono text-[11px] animate-pulse">
                  💡 <strong>Gesto de Toque Automotivo:</strong> Pressione e segure o centro da tela por <strong>1 segundo</strong> para abrir o menu rápido de seleção de painéis em tempo real.
                </div>
              )}

              {/* CATEGORY SELECTOR NAVIGATION RIBBON FOR 7-INCH DISPLAYS (Only rendered in Cockpit mode) */}
              {displayMode === 'cockpit' && (
                <div className="w-full bg-slate-950/80 backdrop-blur-md border-t border-white/10 grid grid-cols-7 gap-1.5 p-2 h-16 shrink-0 relative z-20 rounded-t-xl mt-2 select-none">
                  <button
                    onClick={() => setCockpitCategory('panel')}
                    className={`flex flex-col items-center justify-center rounded-xl transition-all ${
                      cockpitCategory === 'panel'
                        ? 'bg-gradient-to-br from-red-650 to-rose-600 text-white shadow-lg shadow-red-950/40 font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <Gauge size={16} />
                    <span className="text-[9px] md:text-[10px] mt-0.5 tracking-wider font-mono">PAINEL</span>
                  </button>

                  <button
                    onClick={() => setCockpitCategory('performance')}
                    className={`flex flex-col items-center justify-center rounded-xl transition-all ${
                      cockpitCategory === 'performance'
                        ? 'bg-gradient-to-br from-red-650 to-rose-600 text-white shadow-lg shadow-red-950/40 font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <Zap size={16} />
                    <span className="text-[9px] md:text-[10px] mt-0.5 tracking-wider font-mono">DIGITAL</span>
                  </button>

                  <button
                    onClick={() => setCockpitCategory('motor')}
                    className={`flex flex-col items-center justify-center rounded-xl transition-all ${
                      cockpitCategory === 'motor'
                        ? 'bg-gradient-to-br from-red-650 to-rose-600 text-white shadow-lg shadow-red-950/40 font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <Thermometer size={16} />
                    <span className="text-[9px] md:text-[10px] mt-0.5 tracking-wider font-mono">MOTOR</span>
                  </button>

                  <button
                    onClick={() => setCockpitCategory('dynamics')}
                    className={`flex flex-col items-center justify-center rounded-xl transition-all ${
                      cockpitCategory === 'dynamics'
                        ? 'bg-gradient-to-br from-red-650 to-rose-600 text-white shadow-lg shadow-red-950/40 font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <Activity size={16} />
                    <span className="text-[9px] md:text-[10px] mt-0.5 tracking-wider font-mono">TURBO</span>
                  </button>

                  <button
                    onClick={() => setCockpitCategory('tpms')}
                    className={`flex flex-col items-center justify-center rounded-xl transition-all ${
                      cockpitCategory === 'tpms'
                        ? 'bg-gradient-to-br from-red-650 to-rose-600 text-white shadow-lg shadow-red-950/40 font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <Layers size={16} />
                    <span className="text-[9px] md:text-[10px] mt-0.5 tracking-wider font-mono">PNEUS</span>
                  </button>

                  <button
                    onClick={() => setCockpitCategory('launcher')}
                    className={`flex flex-col items-center justify-center rounded-xl transition-all ${
                      cockpitCategory === 'launcher'
                        ? 'bg-gradient-to-br from-indigo-650 to-blue-600 text-white shadow-lg shadow-indigo-950/40 font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-100/10'
                    }`}
                  >
                    <Grid size={16} />
                    <span className="text-[9px] md:text-[10px] mt-0.5 tracking-wider font-mono">APPS</span>
                  </button>

                  <button
                    onClick={() => setCockpitCategory('options')}
                    className={`flex flex-col items-center justify-center rounded-xl transition-all bg-zinc-900 border border-zinc-800 ${
                      cockpitCategory === 'options'
                        ? 'bg-gradient-to-br from-slate-100 to-white text-slate-950 border-0 font-black shadow-lg shadow-white/5'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <Sliders size={16} />
                    <span className="text-[9px] md:text-[10px] mt-0.5 tracking-wider font-mono">AJUSTES</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DETAILED COMPLETE DIAGNOSTICS SCANNER */}
          {activeTab === 'diagnostics' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-slate-950/80 border border-white/5 p-4 rounded-xl flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h1 className="text-base font-bold text-slate-200 flex items-center gap-2">
                    <AlertTriangle className="text-amber-500" />
                    Módulo de Diagnóstico OBD2 Completo
                  </h1>
                  <p className="text-xs text-slate-500">Leia, analise e apague códigos de falha de injeção, freios, airbags e transmissão via barramento CAN Bus.</p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setResolvedCodes([]);
                      setActiveFaults([FAULTS_DB[0], FAULTS_DB[1]]);
                      setObdLogs((prev) => ['[SYSTEM] Reiniciando varredura de barramento...', ...prev]);
                    }}
                    className="p-1 px-3 bg-slate-900 hover:bg-slate-800 text-xs border border-white/10 rounded flex items-center gap-2 transition"
                  >
                    <RefreshCw size={12} className="animate-spin" />
                    Escanear Novamente
                  </button>

                  <button
                    onClick={() => {
                      const cleared = activeFaults.map(f => f.code);
                      setResolvedCodes(cleared);
                      setActiveFaults([]);
                      setObdLogs((prev) => ['[OK] Comando 04 (Limpar DTCs) enviado com sucesso!', ...prev]);
                    }}
                    className="p-1 px-3 bg-red-650 hover:bg-red-700 text-xs rounded text-white flex items-center gap-2 transition font-bold"
                  >
                    <Trash2 size={12} />
                    Apagar Códigos (DTC Clear)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Active Faults List */}
                <div className="lg:col-span-2 space-y-4">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    CÓDIGOS DE ADVERTÊNCIA RECENTES DETECTADOS
                  </h2>

                  {activeFaults.length === 0 ? (
                    <div className="bg-slate-900/40 border border-emerald-500/10 p-8 rounded-xl text-center space-y-2">
                      <div className="w-12 h-12 rounded-full bg-emerald-950/50 text-emerald-500 flex items-center justify-center mx-auto">
                        <Cpu size={24} />
                      </div>
                      <h3 className="text-sm font-bold text-emerald-400">Nenhuma Falha Registrada (MIL Light Off)</h3>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">Todos os módulos de controle (ECU, ABS, Airbag, BCM) operando no padrão calibração original de fábrica.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activeFaults.map((fault) => (
                        <div
                          key={fault.code}
                          className="bg-slate-950 border border-white/5 hover:border-red-500/20 rounded-xl p-4 transition duration-150 flex flex-col justify-between gap-3 relative overflow-hidden"
                        >
                          <div className="absolute top-0 right-0 w-1 px-1.5 h-full bg-red-500" />
                          
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="bg-red-950 text-red-500 border border-red-800/40 text-xs font-mono font-extrabold px-2.5 py-0.5 rounded leading-none">
                                  {fault.code}
                                </span>
                                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                                  MODULO: {fault.system}
                                </span>
                                <span className="text-[10px] bg-amber-950/85 text-amber-500 px-1.5 rounded">
                                  Gravidade: {fault.severity}
                                </span>
                              </div>
                              <h3 className="text-sm font-bold text-slate-200 mt-2">{fault.title}</h3>
                              <p className="text-xs text-slate-400 mt-1">{fault.description}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-white/5 pt-3 text-xs font-mono">
                            <div>
                              <strong className="text-amber-500 block mb-1">Causas Prováveis:</strong>
                              <ul className="list-disc pl-4 space-y-1 text-slate-400">
                                {fault.causes.map((c, i) => (
                                  <li key={i}>{c}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <strong className="text-indigo-400 block mb-1">Procedimento Soluções:</strong>
                              <ul className="list-disc pl-4 space-y-1 text-slate-400">
                                {fault.solutions.map((s, i) => (
                                  <li key={i}>{s}</li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* Trigger AI Diagnosis Button */}
                          <div className="flex justify-end border-t border-white/5 pt-3">
                            <button
                              onClick={() => {
                                setDiagnosedDtc(fault.code);
                                runAiDiagnostic(fault.code);
                              }}
                              className="px-3 py-1.5 bg-gradient-to-r from-purple-700 to-indigo-800 hover:from-purple-650 hover:to-indigo-750 rounded-lg text-xs text-white font-bold flex items-center gap-2 active:scale-95 transition"
                            >
                              <Cpu size={13} />
                              Gerar Laudo Técnico Especializado por IA
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Manual search database */}
                  <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 space-y-3">
                    <h3 className="text-xs font-bold text-slate-300 font-mono">Consultar outro código na base DashX Pro:</h3>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-2.5 text-slate-500" size={14} />
                        <input
                          type="text"
                          placeholder="Digite aqui (Ex: P0171, P0420, P0234, C0035...)"
                          value={customDtcSearch}
                          onChange={(e) => setCustomDtcSearch(e.target.value.toUpperCase())}
                          className="w-full bg-slate-950 text-xs border border-white/10 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-red-500 font-mono"
                        />
                      </div>
                      <button
                        onClick={() => {
                          const matched = FAULTS_DB.find((f) => f.code === customDtcSearch);
                          if (matched) {
                            if (!activeFaults.some((x) => x.code === matched.code)) {
                              setActiveFaults((prev) => [...prev, matched]);
                              setObdLogs((prev) => [`[OBD DATABASE] Adicionado código ${matched.code} ao painel ativo`, ...prev]);
                            }
                          } else {
                            // Run dynamic analysis instantly on custom code
                            runAiDiagnostic(customDtcSearch || 'P0100');
                          }
                        }}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs text-white rounded-lg font-bold"
                      >
                        Pesquisar & Injetar
                      </button>
                    </div>
                  </div>
                </div>

                {/* Diagnostics Right Area: Real-Time Gemini Diagnosis Reports */}
                <div className="space-y-4">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">
                    LAUDO TÉCNICO COMPLETO INTELIGENTE (IA)
                  </h2>

                  <div className="bg-slate-950 border border-white/5 rounded-xl p-4 space-y-4 min-h-[300px] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 border-b border-white/5 pb-2 mb-3">
                        <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                        <span className="text-xs font-mono font-bold text-slate-300">DashX Pro AI Technical Report</span>
                      </div>

                      {loadingAiReport ? (
                        <div className="py-12 text-center space-y-3">
                          <div className="w-8 h-8 rounded-full border-2 border-dashed border-purple-500 animate-spin mx-auto" />
                          <p className="text-xs text-slate-400 font-mono animate-pulse">Sintonizando com o assistente inteligente...</p>
                        </div>
                      ) : aiReport ? (
                        <div className="text-xs text-slate-300 font-mono overflow-y-auto max-h-[350px] space-y-2 pr-1 select-text whitespace-pre-wrap leading-relaxed">
                          {aiReport}
                        </div>
                      ) : (
                        <div className="py-12 text-center text-slate-500">
                          <HelpCircle size={32} className="mx-auto text-slate-700 mb-2" />
                          <p className="text-xs max-w-xs mx-auto leading-relaxed">Nenhum laudo gerado no momento. Selecione a opção "Gerar Laudo por IA" em uma das falhas OBD acima para carregar diagramas de reparo detalhados.</p>
                        </div>
                      )}
                    </div>

                    <div className="bg-slate-900/60 p-3 rounded text-[11px] text-slate-400 border border-white/5 font-mono">
                      <span>IA alimentadora: <strong>gemini-3.5-flash</strong></span>
                      <p className="text-[10px] text-slate-500 mt-1">Garante conformidade mecânica em montadoras internacionais.</p>
                    </div>
                  </div>

                  {/* Operational Logs terminal showing canlı CAN packet log frames */}
                  <div className="bg-slate-950 border border-white/5 rounded-xl p-3 font-mono text-[10px]">
                    <div className="flex justify-between items-center text-slate-500 border-b border-white/5 pb-2 mb-2">
                      <span>CONSOLE LOGGER DE BARRAMENTO (PID/CAN)</span>
                      <span className="text-red-500 animate-pulse text-[9px] font-bold">STREAMING ACTIVE</span>
                    </div>
                    <div className="space-y-1 max-h-32 overflow-y-auto select-none">
                      {obdLogs.map((log, index) => (
                        <div key={index} className="text-slate-400 leading-snug">
                          {log}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INTEGRATED NAVIGATION GPS SIMULATOR (Modes, Full, Split, Compass details) */}
          {activeTab === 'gps' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-slate-950/80 border border-white/5 p-4 rounded-xl flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-base font-bold text-slate-200">Navegação Integrada e Mapas em Tempo Real</h1>
                  <p className="text-xs text-slate-500">Substitua o velocímetro padrão por orientação cartográfica do seu aplicativo preferido.</p>
                </div>

                <div className="flex gap-2">
                  <div className="bg-slate-900 border border-white/10 rounded p-0.5 flex">
                    {(['google', 'waze', 'osm'] as const).map((prov) => (
                      <button
                        key={prov}
                        onClick={() => setMapsProvider(prov)}
                        className={`px-3 py-1 rounded text-xs capitalize ${
                          mapsProvider === prov ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400'
                        }`}
                      >
                        {prov === 'osm' ? 'OpenStreetMap' : prov}
                      </button>
                    ))}
                  </div>

                  <div className="bg-slate-900 border border-white/10 rounded p-0.5 flex">
                    {(['fullscreen', 'split', 'floating'] as const).map((lay) => (
                      <button
                        key={lay}
                        onClick={() => setMapsLayout(lay)}
                        className={`px-3 py-1 rounded text-xs capitalize ${
                          mapsLayout === lay ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400'
                        }`}
                      >
                        {lay === 'fullscreen' ? 'Tela Cheia' : lay === 'split' ? 'Dividida' : 'Flutuante'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Simulated active dynamic map canvas */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                <div className="lg:col-span-2 relative min-h-[400px] bg-slate-900 rounded-2xl overflow-hidden border border-white/10">
                  {/* Maps interface drawing simulated beautiful highway navigation screen */}
                  <div className="absolute inset-0 z-0 bg-[#0e131f]">
                    {/* Road lanes layout */}
                    <div className="absolute left-1/2 top-0 w-24 h-full bg-slate-800 -translate-x-1/2 border-x-4 border-slate-700/60 flex flex-col justify-around items-center">
                      <div className="w-1.5 h-12 bg-yellow-400" />
                      <div className="w-1.5 h-12 bg-yellow-400" />
                      <div className="w-1.5 h-12 bg-yellow-400" />
                      <div className="w-1.5 h-12 bg-yellow-400" />
                      <div className="w-1.5 h-12 bg-yellow-400" />
                    </div>

                    {/* Secondary roads layout */}
                    <div className="absolute top-1/3 left-0 right-0 h-16 bg-slate-800 border-y-4 border-slate-705" />

                    {/* Blue Location Dot indicating current movement */}
                    <div className="absolute left-1/2 top-2/3 w-8 h-8 bg-blue-500/20 rounded-full -translate-x-1/2 flex items-center justify-center">
                      <div className="w-4 h-4 bg-blue-500 rounded-full border border-white animate-pulse" />
                    </div>

                    {/* Simulated visual UI details of navigation overlay */}
                    <div className="absolute top-4 left-4 p-3 bg-slate-950/90 border border-white/15 rounded-lg max-w-xs font-sans text-xs">
                      <span className="text-slate-500 text-[10px] block font-mono">PROVEDOR ATIVO: {provTitle(mapsProvider)}</span>
                      <strong className="text-white text-sm block mt-1">Curva à esquerda em 500m</strong>
                      <p className="text-slate-400 text-[11px] mt-0.5">Av. Alfredo Agache - Rio de Janeiro</p>
                    </div>

                    <div className="absolute bottom-4 right-4 p-3 bg-slate-950/90 border border-white/15 rounded-lg font-mono text-center text-xs">
                      <div className="text-[10px] text-slate-500 uppercase">Velocidade Corrente</div>
                      <div className="text-2xl font-bold text-white">{sensors.speed} km/h</div>
                      <span className="text-[9px] text-slate-400">Limite de Velocidade: 90 km/h</span>
                    </div>
                  </div>

                  {/* Navigation stats overlay HUD */}
                  <div className="absolute bottom-4 left-4 p-3 bg-slate-950/90 border border-white/10 rounded-lg max-w-xs font-mono text-xs">
                    <div className="flex justify-between gap-4">
                      <span>Tempo Restante:</span>
                      <strong className="text-emerald-400">18 minutos</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span>Distância Restante:</span>
                      <strong className="text-indigo-400">14.8 km</strong>
                    </div>
                  </div>
                </div>

                {/* Right columns: Compass, altitude and quick navigation configuration parameters */}
                <div className="space-y-4">
                  <div className="bg-slate-950 border border-white/5 rounded-xl p-4 text-center">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono mb-4">
                      BÚSSOLA DIGITAL MARÍTIMA INTEGRADA
                    </h3>
                    
                    <div className="relative w-36 h-36 border-4 border-slate-900 bg-slate-950/50 rounded-full mx-auto flex items-center justify-center shadow-lg">
                      {/* Compass dial indicators */}
                      <span className="absolute top-1 text-[10px] font-bold text-red-500">N</span>
                      <span className="absolute right-2 text-[10px] font-bold text-slate-400">E</span>
                      <span className="absolute bottom-1 text-[10px] font-bold text-slate-400">S</span>
                      <span className="absolute left-2 text-[10px] font-bold text-slate-400">W</span>

                      {/* Moving needle centered around sensors roll/pitch */}
                      <div
                        className="w-1 h-28 bg-gradient-to-b from-red-500 to-indigo-500 origin-center absolute top-4 z-10 transition-transform duration-150"
                        style={{ transform: `rotate(${-sensors.roll * 6}deg)` }}
                      />
                      <div className="w-3 h-3 bg-white rounded-full border-2 border-slate-900 absolute z-20" />
                    </div>

                    <div className="mt-4 font-mono">
                      <div className="text-slate-400 text-xs">RUMO AUTOMOTIVO</div>
                      <strong className="text-2xl text-white font-display">024° NORDESTE</strong>
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-white/5 rounded-xl p-4 font-mono text-xs space-y-3">
                    <h4 className="text-xs font-bold text-slate-300">OPÇÕES DE INTEGRAÇÃO DO CHICOTE CAN BUS</h4>
                    <p className="text-[11px] text-slate-500">
                      O DashX Pro sincroniza automaticamente as coordenadas GPS do seu celular ou tablet com as leituras físicas do sensor de roda ABS. Isto assegura leitura precisa da velocidade caso o túnel cause perda de satélite GPS!
                    </p>
                    <div className="border border-white/5 p-3 rounded bg-slate-900/60">
                      <span className="text-[10px] text-indigo-400 block pb-1">PRECISÃO DE HODÔMETRO COMPENSANTE</span>
                      <span className="text-emerald-400 text-xs font-bold">100% de Calibração Ativa</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 4: COMPREHENSIVE DASHCAM / SECURITY RECORDERS SECURITY */}
          {activeTab === 'dashcam' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-slate-950/80 border border-white/5 p-4 rounded-xl flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-base font-bold text-slate-200 flex items-center gap-2">
                    <Video size={18} className="text-red-500" />
                    Câmeras Extras e Gravador de Viagem (Dashcam)
                  </h1>
                  <p className="text-xs text-slate-500">Módulos de gravação contínua em nuvem ou disco local. Ideal para análise de telemetria posterior.</p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={toggleCamera}
                    className={`p-2 px-4 text-xs font-bold rounded-lg transition-colors duration-150 flex items-center gap-2 ${
                      cameraPermissionGranted ? 'bg-red-600 text-white' : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10'
                    }`}
                  >
                    <Camera size={14} />
                    {cameraPermissionGranted ? 'Desligar Câmera' : 'Sintonizar Câmera Interna/USB'}
                  </button>

                  <button
                    onClick={() => setIsRecordingCamera(!isRecordingCamera)}
                    disabled={!cameraPermissionGranted}
                    className={`p-2 px-4 text-xs font-bold rounded-lg transition ${
                      isRecordingCamera ? 'bg-amber-600 text-white animate-pulse' : 'bg-slate-900 text-slate-500'
                    }`}
                  >
                    {isRecordingCamera ? 'PARAR GRAVAÇÃO REC' : 'GRAVAR TELEMETRIA CONTÍNUA'}
                  </button>
                </div>
              </div>

              {/* Dashcam view side by side with telemetric hud simulation */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Active Camera viewport */}
                <div className="lg:col-span-2 relative min-h-[380px] bg-slate-950 rounded-2xl border border-white/10 overflow-hidden flex flex-col items-center justify-center">
                  
                  {cameraPermissionGranted && !videoError ? (
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover rounded-2xl absolute inset-0 z-0"
                      muted
                      playsInline
                    />
                  ) : null}

                  {/* Fallback styling placeholder for video */}
                  {(!cameraPermissionGranted || videoError) && (
                    <>
                      <AdasRadarCanvas
                        speed={sensors.speed}
                        rpm={sensors.rpm}
                        isRecording={isRecordingCamera}
                        gForceX={sensors.gForceX}
                        gForceY={sensors.gForceY}
                      />
                      <div className="text-center p-5 text-slate-300 max-w-sm absolute z-10 space-y-2 bg-slate-950/85 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl shadow-black/80 m-4">
                        <Camera size={34} className="mx-auto text-indigo-400 animate-pulse" />
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider">Módulo Radar ADAS Integrado</h3>
                        <p className="text-[11px] text-slate-400 leading-relaxed">Clique em "Sintonizar Câmera Interna/USB" para habilitar feed de vídeo real. O simulador de radar vetorial está ativo.</p>
                        {videoError && (
                          <div className="p-2 bg-amber-950/50 border border-amber-800/30 rounded font-mono text-[9px] text-amber-400 leading-normal text-left">
                            <strong>Nota de Ingress:</strong> {videoError}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* Active telemetria overlay on Camera viewport */}
                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-transparent to-black/30 p-4 pointer-events-none flex flex-col justify-between font-mono text-xs">
                    
                    <div className="flex justify-between items-start">
                      <div className="bg-red-650 text-white font-extrabold px-2 py-0.5 rounded flex items-center gap-1 text-[10px]">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        <span>{isRecordingCamera ? 'GRAVANDO TELEMETRIA CONTÍNUA ARQUIVO_RAW' : 'HUD SIMULAÇÃO'}</span>
                      </div>
                      <div className="text-right text-slate-300 text-[10px]">
                        <span>COCKPIT_CAM_FRONTAL</span>
                        <div className="text-[9px] text-slate-500">60 FPS | 1080p | AVC</div>
                      </div>
                    </div>

                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <div className="text-3xl font-bold font-display text-white italic">{sensors.speed} km/h</div>
                        <div className="bg-slate-900/90 px-2 py-0.5 rounded text-[10px] text-slate-400">
                          RPM: <span className="text-red-500 font-bold">{sensors.rpm}</span>
                        </div>
                      </div>

                      <div className="text-right space-y-1 text-slate-400 text-[10px]">
                        <div>LAT G: <span className="text-white font-bold">{sensors.gForceX}G</span></div>
                        <div>LON G: <span className="text-white font-bold">{sensors.gForceY}G</span></div>
                        <div>BAT: <span className="text-emerald-400 font-bold">{sensors.battery.toFixed(1)}V</span></div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Configuration Sidebar */}
                <div className="space-y-4">
                  <div className="bg-slate-950 border border-white/5 rounded-xl p-4 font-mono text-xs space-y-4">
                    <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                      REGISTRO DE EVENTOS DA DASHCAM
                    </h3>

                    <div className="space-y-2">
                      <div className="p-2.5 bg-slate-900/60 rounded border-l-4 border-yellow-500">
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Instância do Evento</span>
                          <span>21:14 UTC</span>
                        </div>
                        <p className="font-bold text-white mt-1">Arrancada forte ultrapassou 1.2G</p>
                      </div>

                      <div className="p-2.5 bg-slate-900/60 rounded border-l-4 border-indigo-500">
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Instância do Evento</span>
                          <span>21:10 UTC</span>
                        </div>
                        <p className="font-bold text-white mt-1">Câmera linkada via drivers V4L2</p>
                      </div>

                      <div className="p-2.5 bg-slate-900/60 rounded border-l-4 border-emerald-500">
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Instância do Evento</span>
                          <span>21:05 UTC</span>
                        </div>
                        <p className="font-bold text-white mt-1">Armazenamento local configurado: 32GB Livres</p>
                      </div>
                    </div>

                    <div className="pt-2">
                      <label className="text-[10px] text-slate-400 block mb-1">Qualidade de Compressão de Vídeo:</label>
                      <select className="bg-slate-900 text-white text-xs border border-white/10 rounded p-1.5 w-full">
                        <option>Alta Definição (1080p, 60fps) - Padrão AMG</option>
                        <option>Econômico (720p, 30fps) - Recomendado Multimídias</option>
                        <option>Apenas Sensores Telemetria (Arquivo XML CSV)</option>
                      </select>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 5: AI VIRTUAL AUTOCOACH ASSISTANT CHATBOT */}
          {activeTab === 'assistant' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-slate-950/80 border border-white/5 p-4 rounded-xl flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h1 className="text-base font-bold text-slate-200">Co-Piloto & Mecânico Engenheiro IA</h1>
                  <p className="text-xs text-slate-500">Obtenha diagnósticos instantâneos avançados, conselhos sobre fiação OBD, remapeamento de injeção eletrônica e torque.</p>
                </div>
                <div className="bg-purple-950/40 border border-purple-800/30 px-3 py-1.5 rounded-lg text-xs font-mono text-purple-400">
                  Modelo: <strong>Gemini 3.5 Flash</strong> (Direct API)
                </div>
              </div>

              {/* Dynamic Interactive Chat Console */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Chat window */}
                <div className="lg:col-span-2 bg-slate-950 border border-white/5 rounded-2xl flex flex-col h-[520px] justify-between relative overflow-hidden">
                  
                  {/* Message stack */}
                  <div className="flex-1 p-4 overflow-y-auto space-y-4 max-h-[440px] scrollbar-thin">
                    {chatMessages.map((msg, index) => {
                      const isUser = msg.role === 'user';
                      return (
                        <div
                          key={index}
                          className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}
                        >
                          <div
                            className={`max-w-[85%] rounded-xl p-3.5 text-xs leading-relaxed font-mono ${
                              isUser
                                ? 'bg-indigo-650 text-white rounded-br-none'
                                : 'bg-slate-900/90 text-slate-200 border border-white/5 rounded-bl-none font-sans'
                            }`}
                          >
                            <span className="text-[10px] text-slate-500 block uppercase font-mono mb-1 font-bold">
                              {isUser ? 'VOCÊ' : 'MECÂNICO CO-PILOTO IA'}
                            </span>
                            <p className="select-text whitespace-pre-wrap leading-relaxed">
                              {msg.content}
                            </p>
                          </div>
                        </div>
                      );
                    })}

                    {chatLoading && (
                      <div className="flex justify-start">
                        <div className="bg-slate-900/90 text-slate-400 border border-white/5 rounded-xl rounded-bl-none p-3 max-w-[80%] font-mono text-xs flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
                          <span>Escrevendo um laudo de engenharia...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Message Input trigger */}
                  <div className="p-3 border-t border-white/5 bg-slate-950/90 flex gap-2">
                    <input
                      type="text"
                      placeholder="Pergunte (Ex: O que causa a fumaça azulada? Como ler pressão do coletor MAF?)"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessageToChat()}
                      className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                    />
                    <button
                      onClick={sendMessageToChat}
                      disabled={chatLoading}
                      className="px-4 bg-purple-700 hover:bg-purple-600 active:scale-95 transition text-xs font-bold rounded-xl text-white flex items-center justify-center gap-1"
                    >
                      <Send size={14} />
                      <span>Enviar</span>
                    </button>
                  </div>

                </div>

                {/* Right side suggestions */}
                <div className="space-y-4">
                  <div className="bg-slate-950 border border-white/5 p-4 rounded-xl space-y-3 font-mono text-xs">
                    <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                      SALA DE AJUDA DOS PREPARADORES
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Clique em um dos tópicos rápidos abaixo para fazer uma consulta em tempo real:
                    </p>

                    <div className="space-y-2">
                      {[
                        'Como diagnosticar bobinas de ignição fraca com P0300 P0171',
                        'Dicas de economia de combustível com bicos limpos e MAF',
                        'Instalar um notebook via cabo OBD USB na multimídia do carro',
                        'O que significa AFR 12.5 na puxada do turbo de alta força'
                      ].map((topic, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setChatInput(topic);
                          }}
                          className="w-full text-left p-2.5 rounded bg-slate-900/60 hover:bg-slate-800 border border-white/5 text-[11px] text-slate-300 font-mono block hover:border-purple-500/30 transition"
                        >
                          &gt; {topic}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 6: CUSTOM DRAGGABLE WIDGET EDITOR */}
          {activeTab === 'editor' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-slate-950/80 border border-white/5 p-4 rounded-xl flex justify-between items-center gap-4 flex-wrap">
                <div>
                  <h1 className="text-base font-bold text-slate-200">Editor Visual de Widgets Custom</h1>
                  <p className="text-xs text-slate-500">Arraste, redimensione e mude cores de qualquer sensor OBD2 para criar o layout perfeito do seu mockup de corrida.</p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setCustomWidgets(DEFAULT_WIDGETS);
                      setSelectedWidgetId(null);
                    }}
                    className="p-1 px-3 bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs text-slate-300 rounded transition"
                  >
                    Resetar Widgets
                  </button>

                  <button
                    onClick={() => {
                      const newId = `w-${Date.now()}`;
                      const newWidget: CustomWidget = {
                        id: newId,
                        name: 'Temperatura do Óleo',
                        sensorId: 'oilTemp',
                        x: 20,
                        y: 40,
                        w: 20,
                        h: 20,
                        color: '#a855f7',
                        type: 'digital',
                      };
                      setCustomWidgets([...customWidgets, newWidget]);
                      setSelectedWidgetId(newId);
                    }}
                    className="p-1 px-3 bg-cyan-700 hover:bg-cyan-650 text-xs text-white rounded transition font-bold"
                  >
                    Adicionar Widget +
                  </button>
                </div>
              </div>

              {/* Graphic Editor Workplace Frame */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                
                {/* Visual Blueprint Grid Editor representation area */}
                <div className="lg:col-span-3 bg-[#030306] border-2 border-dashed border-cyan-500/25 rounded-2xl relative min-h-[380px] p-4 flex flex-col justify-between">
                  <span className="text-[10px] font-mono text-indigo-400 block pb-1 border-b border-white/5 uppercase">
                    Mapeamento de Eixos X,Y de Widgets Selecionados (Arraste Simulação)
                  </span>

                  <div className="relative flex-1 bg-slate-950/60 rounded-xl my-4 min-h-[300px]">
                    {customWidgets.map((widget) => {
                      const isSelected = selectedWidgetId === widget.id;
                      return (
                        <div
                          key={widget.id}
                          onClick={() => setSelectedWidgetId(widget.id)}
                          className={`absolute p-3 rounded-lg border text-xs font-mono transition-transform duration-100 cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 border-cyan-500 scale-105 shadow-[0_0_15px_rgba(6,182,212,0.3)] z-20'
                              : 'bg-black border-white/5 hover:border-cyan-500/30 text-slate-400 z-10'
                          }`}
                          style={{
                            left: `${widget.x}%`,
                            top: `${widget.y}%`,
                            width: `${widget.w * 6}px`,
                            borderColor: isSelected ? '#06b6d4' : `${widget.color}40`,
                          }}
                        >
                          <div className="flex justify-between items-center mb-1 text-[9px] text-slate-500 uppercase">
                            <span>{widget.name}</span>
                            <span className="font-bold text-slate-300">{widget.sensorId}</span>
                          </div>
                          
                          <div className="font-bold text-[14px] text-white" style={{ color: widget.color }}>
                            {/* Live simulated val representation */}
                            {typeof sensors[widget.sensorId] === 'number' ? (sensors[widget.sensorId] as number).toFixed(0) : sensors[widget.sensorId]} {widget.sensorId === 'rpm' ? 'RPM' : widget.sensorId === 'speed' ? 'km/h' : widget.sensorId === 'boost' ? 'BAR' : 'unit'}
                          </div>

                          <div className="text-[8px] font-mono text-slate-600 mt-2 flex justify-between">
                            <span>w: {widget.w} h: {widget.h}</span>
                            <span>x: {widget.x}% y: {widget.y}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <span className="text-[9px] font-mono text-slate-600 text-center uppercase tracking-widest block">
                    CLIQUE EM UM WIDGET ACIMA PARA EDITAR SEUS VALORES NO PAINEL DIREITO
                  </span>

                </div>

                {/* Widgets Control Options Pane */}
                <div className="space-y-4">
                  <div className="bg-slate-950 border border-white/5 rounded-xl p-4 space-y-4 font-mono text-xs">
                    <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                      PROPRIEDADES DO INDICADOR
                    </h3>

                    {selectedWidgetId ? (
                      (() => {
                        const widget = customWidgets.find((w) => w.id === selectedWidgetId);
                        if (!widget) return null;
                        return (
                          <div className="space-y-3">
                            <div>
                              <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Título Amigável:</label>
                              <input
                                type="text"
                                value={widget.name}
                                onChange={(e) => {
                                  setCustomWidgets(customWidgets.map(w => w.id === widget.id ? { ...w, name: e.target.value } : w));
                                }}
                                className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-white text-xs"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Sinal do Sensor OBD:</label>
                              <select
                                value={widget.sensorId}
                                onChange={(e) => {
                                  setCustomWidgets(customWidgets.map(w => w.id === widget.id ? { ...w, sensorId: e.target.value as keyof SensorValues } : w));
                                }}
                                className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-white text-xs"
                              >
                                <option value="rpm">RPM do Motor</option>
                                <option value="speed">Velocidade Corrente</option>
                                <option value="boost">Pressão do Turbo</option>
                                <option value="coolantTemp">Temperatura do Bloco</option>
                                <option value="oilTemp">Temperatura Óleo</option>
                                <option value="oilPress">Pressão Óleo</option>
                                <option value="afr">Mistura Sonda Lambda AFR</option>
                                <option value="battery">Tensão Linha 15 Bateria</option>
                              </select>
                            </div>

                            {/* Position Controls */}
                            <div className="grid grid-cols-2 gap-1.5">
                              <div>
                                <label className="text-[9px] text-slate-500 block mb-1">Posição X (%):</label>
                                <input
                                  type="number"
                                  min="0"
                                  max="80"
                                  value={widget.x}
                                  onChange={(e) => {
                                    setCustomWidgets(customWidgets.map(w => w.id === widget.id ? { ...w, x: Number(e.target.value) } : w));
                                  }}
                                  className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-white text-xs"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] text-slate-500 block mb-1">Posição Y (%):</label>
                                <input
                                  type="number"
                                  min="0"
                                  max="80"
                                  value={widget.y}
                                  onChange={(e) => {
                                    setCustomWidgets(customWidgets.map(w => w.id === widget.id ? { ...w, y: Number(e.target.value) } : w));
                                  }}
                                  className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-white text-xs"
                                />
                              </div>
                            </div>

                            {/* Width Height */}
                            <div className="grid grid-cols-2 gap-1.5">
                              <div>
                                <label className="text-[9px] text-slate-500 block mb-1">Largura (W):</label>
                                <input
                                  type="number"
                                  min="10"
                                  max="50"
                                  value={widget.w}
                                  onChange={(e) => {
                                    setCustomWidgets(customWidgets.map(w => w.id === widget.id ? { ...w, w: Number(e.target.value) } : w));
                                  }}
                                  className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-white text-xs"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] text-slate-500 block mb-1">Paleta Cor:</label>
                                <input
                                  type="color"
                                  value={widget.color}
                                  onChange={(e) => {
                                    setCustomWidgets(customWidgets.map(w => w.id === widget.id ? { ...w, color: e.target.value } : w));
                                  }}
                                  className="w-full h-8 bg-slate-900 border border-white/10 rounded overflow-hidden cursor-pointer"
                                />
                              </div>
                            </div>

                            <button
                              onClick={() => {
                                setCustomWidgets(customWidgets.filter(w => w.id !== widget.id));
                                setSelectedWidgetId(null);
                              }}
                              className="w-full py-2 bg-rose-950/40 hover:bg-rose-900 text-rose-400 font-bold border border-rose-800/40 rounded transition text-xs mt-3 block"
                            >
                              Remover Widget
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <p className="text-slate-500 text-[10px] text-center leading-normal py-6">
                        Nenhum widget selecionado para configurações de eixos de rotação. Clique em qualquer um na tela azul ao lado.
                      </p>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 7: HISTÓRICO DE VIAGENS LOGGED LIST */}
          {activeTab === 'trips' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-slate-950 border border-white/5 p-4 rounded-xl flex items-center justify-between gap-4">
                <div>
                  <h1 className="text-base font-bold text-slate-200">Banco de Dados e Histórico de Rotas</h1>
                  <p className="text-xs text-slate-500">Histórico de viagens salvas no banco de dados local DashX Pro.</p>
                </div>

                <button
                  onClick={() => {
                    const newId = `t-${Date.now()}`;
                    const newLog: TripRecord = {
                      id: newId,
                      date: new Date().toISOString().split('T')[0],
                      totalKm: Math.round((20 + Math.random() * 80) * 10) / 10,
                      durationMinutes: Math.round(25 + Math.random() * 60),
                      avgSpeed: Math.round(55 + Math.random() * 30),
                      fuelAverage: Math.round((10 + Math.random() * 5) * 10) / 10,
                      maxRpm: Math.round(4500 + Math.random() * 2000),
                      gForcePeak: Math.round((0.8 + Math.random() * 0.9) * 100) / 100,
                    };
                    setTripLogs([newLog, ...tripLogs]);
                  }}
                  className="p-1 px-3 bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-white/10 rounded transition font-bold"
                >
                  Registrar Viagem Corrente
                </button>
              </div>

              {/* Lists of historic logs in a nice compact dynamic list */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {tripLogs.map((log) => (
                  <div key={log.id} className="bg-slate-950 border border-white/5 rounded-xl p-4 space-y-3 font-mono text-xs hover:border-slate-800 transition">
                    <div className="flex justify-between items-center text-[10px] text-slate-500 leading-none">
                      <span>DATA: {log.date}</span>
                      <span className="text-indigo-400 font-bold">#{log.id}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-center py-2 border-y border-white/5">
                      <div>
                        <span className="text-slate-500 text-[10px] block">TOTAL KM</span>
                        <strong className="text-white text-lg font-display">{log.totalKm} km</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] block">TEMPO</span>
                        <strong className="text-white text-lg font-display">{log.durationMinutes} min</strong>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-slate-400">
                      <div className="flex justify-between">
                        <span>Consumo Médio:</span>
                        <strong className="text-emerald-400">{log.fuelAverage} km/L</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Velocidade Média:</span>
                        <strong className="text-white">{log.avgSpeed} km/h</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Pico RPM:</span>
                        <strong className="text-rose-500">{log.maxRpm} RPM</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Aceleração Força G:</span>
                        <strong className="text-amber-500">{log.gForcePeak} G</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </main>

      {/* FOOTER METRICS AND STATUS LIGHTS */}
      <footer className="relative z-10 border-t border-white/5 bg-slate-950 px-4 py-3 flex flex-wrap items-center justify-between text-[11px] text-slate-400 font-mono">
        <div className="flex gap-4">
          <span>Veículo Emulador: <strong className="text-slate-200">{selectedVehicle}</strong></span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline">Canal do Volante Ativo: <strong className="text-emerald-500">CAN Steering Sw_Code 0xAA23</strong></span>
        </div>
        <div className="flex gap-3">
          <span>DashX Pro &copy; 2026</span>
          <span className="text-slate-600">|</span>
          <span className="text-indigo-500 font-bold hover:underline cursor-pointer">Manual do Usuário</span>
        </div>
      </footer>

      {/* REAL OBD2 OBD CONNECTIVITY CENTER MODAL */}
      {showConnectionConfig && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 md:p-6 z-50 animate-fade-in">
          <div className="bg-[#0b0c16] border border-white/10 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 border-b border-white/5 bg-gradient-to-r from-slate-950 to-indigo-950/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                  <Cpu size={18} />
                </div>
                <div>
                  <h3 id="obd-connection-title" className="font-display font-bold text-base text-white">
                    Conexão Física OBD2 (Carro Real)
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono">ELM327 protocol interface engine</p>
                </div>
              </div>
              <button
                onClick={() => setShowConnectionConfig(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1 select-none">
              
              {/* Browser Security / Iframe Sandbox detection advice */}
              <div className="p-3.5 bg-indigo-950/20 rounded-xl border border-indigo-500/20 text-xs text-indigo-200 flex flex-col md:flex-row gap-3 items-start">
                <div className="p-1.5 bg-indigo-900 rounded-lg text-indigo-200 shrink-0 mt-0.5">
                  <HelpCircle size={16} />
                </div>
                <div className="space-y-1">
                  <strong className="text-white block font-medium">Você sabia? Este painel funciona no seu carro de verdade!</strong>
                  <p className="text-indigo-300/95 leading-relaxed">
                    Utilizamos APIs modernas de <strong>Web Bluetooth</strong> e <strong>Web Serial USB</strong> para ler adaptadores padrão OBDII ELM327. Certifique-se de que o motor está rodando ou ignição ligada!
                  </p>
                  <p className="text-[11px] text-indigo-400/95 italic">
                    Nota: Se estiver testando dentro do iFrame do preview e as janelas de pareamento de Bluetooth/USB do navegador não aparecerem, abra este aplicativo em uma aba cheia no Chrome ou Edge utilizando a barra de menu superior.
                  </p>
                </div>
              </div>

              {/* Integration Modes Selection Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Simulated Card */}
                <div 
                  onClick={() => {
                    stopHardwarePolling();
                    setConnectionMode('simulated');
                    setConnection('connected');
                    setSimulating(true);
                    addHardwareLog("Ativado Emulador de telemetria matemática 60FPS.");
                  }}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                    connectionMode === 'simulated' && connection === 'connected'
                      ? 'bg-rose-950/20 border-rose-500' 
                      : 'bg-slate-950/60 border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-rose-400 uppercase tracking-wider font-mono">Modo Demo</span>
                    <div className={`w-2 h-2 rounded-full ${connectionMode === 'simulated' && connection === 'connected' ? 'bg-rose-500 animate-pulse' : 'bg-slate-700'}`} />
                  </div>
                  <strong className="text-[13px] text-white">Simulador Interno</strong>
                  <p className="text-[11px] text-slate-400 leading-normal">
                    Gera dados dinâmicos de velocidade, RPM e tempos para exibição visual imediata no dashboard.
                  </p>
                </div>

                {/* Bluetooth Card */}
                <div 
                  onClick={connectBluetoothOBD}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                    connectionMode === 'bluetooth'
                      ? 'bg-indigo-950/20 border-indigo-500' 
                      : 'bg-slate-950/60 border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">Bluetooth BLE</span>
                    <div className={`w-2 h-2 rounded-full ${connectionMode === 'bluetooth' && connection === 'connected' ? 'bg-indigo-500 animate-pulse' : 'bg-slate-700'}`} />
                  </div>
                  <strong className="text-[13px] text-white">Adaptador BLE ELM327</strong>
                  <p className="text-[11px] text-slate-400 leading-normal">
                    Conexão sem fio direta por Web Bluetooth para multimídias Android ou tablet automotivo.
                  </p>
                </div>

                {/* USB Serial Card */}
                <div 
                  onClick={connectSerialOBD}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                    connectionMode === 'serial'
                      ? 'bg-emerald-950/20 border-emerald-500' 
                      : 'bg-slate-950/60 border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider font-mono">Cabo USB OTG</span>
                    <div className={`w-2 h-2 rounded-full ${connectionMode === 'serial' && connection === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`} />
                  </div>
                  <strong className="text-[13px] text-white">Cabo USB OBD / K-Line</strong>
                  <p className="text-[11px] text-slate-400 leading-normal">
                    Conexão física via cabo serial de altíssima velocidade e zero delay de resposta do barramento.
                  </p>
                </div>
              </div>

              {/* Hardware logs console log */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-mono text-slate-400">Terminal OBD2 Live Monitor:</span>
                  <button 
                    onClick={() => setHardwareLog(['Console limpo.'])} 
                    className="text-slate-500 hover:text-slate-300 underline font-mono text-[10px]"
                  >
                    limpar terminal
                  </button>
                </div>
                <div className="bg-[#030408] border border-white/5 rounded-xl p-3 h-44 overflow-y-auto font-mono text-xs text-indigo-300 space-y-1 scrollbar-thin">
                  {hardwareLog.map((logStr, lIdx) => (
                    <div key={lIdx} className={logStr.includes('❌') ? 'text-rose-400' : logStr.includes('✅') ? 'text-emerald-400' : 'text-indigo-400/80'}>
                      {logStr}
                    </div>
                  ))}
                  {hardwareLog.length === 0 && <div className="text-slate-600">Nenhuma comunicação efetuada ainda.</div>}
                </div>
              </div>

              {/* Guia Curto Instructions */}
              <div className="space-y-1.5 text-xs text-slate-400 leading-relaxed border-t border-white/5 pt-4">
                <span className="font-bold text-slate-200 block text-[11px] uppercase tracking-wider">Passo a Passo de Instalação:</span>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>Ligue o adaptador OBD2 na tomada de diagnósticos do carro (costuma ficar sob a coluna de direção ou console central).</li>
                  <li>Inicie o carro ou ligue a ignição para alimentar a central ECU com energia ativa.</li>
                  <li>Se usar Bluetooth: Vá no menu do Android da multimídia e emparelhe com o dispositivo primeiro.</li>
                  <li>Clique em "Adaptador BLE ELM327" ou "Cabo USB OBD" acima para efetuar a leitura automatizada da telemetria.</li>
                </ol>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-white/5 bg-slate-950 flex justify-between items-center">
              <div className="text-[10px] text-slate-500 font-mono">
                DashX Pro OBD Engine v1.42
              </div>
              <button
                onClick={() => setShowConnectionConfig(false)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs px-4 py-2 rounded-lg transition-all"
              >
                Concluir Configuração
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING THEME SELECTOR MODAL (TRIGGERS FROM LONG-PRESS GESTURE) */}
      {showThemeSelector && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 md:p-6 z-50 animate-fade-in select-none">
          <div className="bg-[#07080f] border border-white/10 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            {/* Modal Header */}
            <div className="p-4 border-b border-white/5 bg-gradient-to-r from-red-950/30 to-rose-950/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white">
                  <Gauge size={18} fill="currentColor" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-white text-xs uppercase tracking-wider">
                    Seletor de Cockpits Virtuais
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono">Toque em qualquer tema para aplicar instantaneamente no painel</p>
                </div>
              </div>
              <button
                onClick={() => setShowThemeSelector(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Themes Grid */}
            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 flex-1 scrollbar-thin">
              {THEMES_LIST.map((theme) => {
                const isSelected = currentTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    onClick={() => {
                      setCurrentTheme(theme.id);
                      setShowThemeSelector(false);
                      if (typeof window !== 'undefined' && (window as any).navigator?.vibrate) {
                        try {
                          (window as any).navigator.vibrate(40);
                        } catch (e) {}
                      }
                      addHardwareLog(`Tema alterado por toque físico: ${theme.name}`);
                    }}
                    className={`p-4 rounded-xl border transition-all text-left relative flex flex-col justify-between hover:bg-slate-900/60 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 border-red-500/50 scale-[1.01] shadow-lg shadow-red-955/25'
                        : 'bg-slate-950/70 border-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold text-slate-200">{theme.name}</span>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isSelected ? 'bg-red-950 text-red-500' : 'bg-slate-900 text-slate-500'}`}>
                        <Zap size={11} />
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed min-h-[32px] line-clamp-2">{theme.style}</p>
                    <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[8px] font-mono text-slate-500 uppercase">
                      <span>Criador: {theme.creator}</span>
                      {isSelected && <span className="text-red-500 font-bold">Ativo</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-white/5 bg-slate-950 flex justify-between items-center text-[10px] font-mono text-slate-400">
              <span>Mantenha pressionado qualquer parte do cockpit para reabrir este menu</span>
              <button
                onClick={() => setShowThemeSelector(false)}
                className="bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 rounded text-white font-bold text-xs"
              >
                Manter Tema Atual
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Help sub-components to reduce file tokens and keep high professional design
function NavCompass({ angle }: { angle: number }) {
  return (
    <div className="relative w-12 h-12 bg-slate-950/80 rounded-full border border-emerald-500/30 flex items-center justify-center mx-auto">
      <div className="w-1 h-10 bg-emerald-500/40 relative transform transition-transform duration-100" style={{ transform: `rotate(${angle}deg)` }}>
        <div className="absolute top-0 left-0 w-1 h-3 bg-red-500 rounded-t" />
      </div>
      <div className="absolute w-2 h-2 bg-white rounded-full border border-slate-900" />
    </div>
  );
}

function GForceChart({ x, y }: { x: number; y: number }) {
  // Map coordinates dynamically inside grid
  const normX = 50 + x * 40;
  const normY = 50 - y * 40;

  return (
    <div className="relative w-28 h-28 border border-white/10 rounded-full mx-auto flex items-center justify-center bg-slate-950">
      {/* Target concentric grid lines */}
      <div className="absolute w-20 h-20 border border-white/5 rounded-full" />
      <div className="absolute w-12 h-12 border border-white/5 rounded-full" />
      
      {/* Horizontal Crosshair lines */}
      <div className="absolute w-full h-[1px] bg-white/5" />
      <div className="absolute h-full w-[1px] bg-white/5" />

      {/* Rotating spot representing actual vehicle acceleration */}
      <div
        className="absolute w-2.5 h-2.5 rounded-full bg-red-500 box-glow-red border border-white shadow-[0_0_10px_#ef4444] transition-all duration-75"
        style={{
          left: `${Math.max(5, Math.min(95, normX))}%`,
          top: `${Math.max(5, Math.min(95, normY))}%`,
          transform: 'translate(-50%, -50%)',
        }}
      />
    </div>
  );
}

function provTitle(provider: string): string {
  if (provider === 'google') return 'GOOGLE MAPS API (STATIC)';
  if (provider === 'waze') return 'WAZE LIVE TRAFFIC CONNECT';
  return 'OPENSTREETMAP OFFLINE PROTOCOL';
}
