import React, { useState, useEffect, useRef } from 'react';
import { 
  Map, 
  Music, 
  Tv, 
  Zap, 
  Sliders, 
  Cpu, 
  Layers, 
  AlertTriangle, 
  Gauge, 
  ExternalLink, 
  Volume2, 
  Play, 
  Pause, 
  ArrowLeft, 
  Navigation, 
  Compass, 
  CheckCircle,
  Wifi,
  Radio,
  Search,
  Plus,
  Minus,
  AlertCircle,
  Clock,
  MapPin,
  Flame,
  CloudLightning,
  Smartphone,
  Check
} from 'lucide-react';
import { SensorValues, ConnectionStatus } from '../types';

interface CarLauncherProps {
  sensors: SensorValues;
  connection: ConnectionStatus;
  connectionMode: 'simulated' | 'bluetooth' | 'serial';
  selectedVehicle: string;
  activeFaults: any[];
  selectedProtocol: string;
  setActiveTab: (tab: any) => void;
  obdLogs?: string[];
  activeApp: 'none' | 'google_maps' | 'waze' | 'spotify';
  setActiveApp: (app: 'none' | 'google_maps' | 'waze' | 'spotify') => void;
}

export function CarLauncher({
  sensors,
  connection,
  connectionMode,
  selectedVehicle,
  activeFaults,
  selectedProtocol,
  setActiveTab,
  obdLogs = [],
  activeApp,
  setActiveApp
}: CarLauncherProps) {
  
  // Real-time Device Geolocation Tracker (Real GPS)
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: -22.906846, lng: -43.172896 }); // Default Copacabana
  const [customDestination, setCustomDestination] = useState<string>('');
  const [geocodeQuery, setGeocodeQuery] = useState<string>('');
  const [showAddressAlert, setShowAddressAlert] = useState<boolean>(false);
  const [distanceRemaining, setDistanceRemaining] = useState<number>(14.8); // in km
  const [gpsStatus, setGpsStatus] = useState<'searching' | 'active' | 'blocked'>('searching');
  const [realSpeed, setRealSpeed] = useState<number | null>(null);
  
  // Custom navigation parameters
  const [mapZoom, setMapZoom] = useState<number>(15);
  const [mapType, setMapType] = useState<'vector' | 'satellite' | 'traffic'>('vector');
  const [mapOffset, setMapOffset] = useState<number>(0);
  const [directionAngle, setDirectionAngle] = useState<number>(92); // Eastwards
  
  // Waze reported hazards list (can be added by user live during simulation)
  const [hazards, setHazards] = useState<Array<{ id: number; type: 'police' | 'radar' | 'accident' | 'jam'; x: number; y: number; label: string }>>([
    { id: 1, type: 'police', x: 220, y: 120, label: '👮 Blitz a 300m' },
    { id: 2, type: 'radar', x: 150, y: 320, label: '📸 Radar 80 km/h' },
    { id: 3, type: 'accident', x: 340, y: 220, label: '⚠️ Colisão Leve' }
  ]);
  const [selectedHazardReport, setSelectedHazardReport] = useState<string | null>(null);

  // Spotify real physical audio controller & playlist state
  const playlist = [
    {
      title: 'Neon Nights (Synthwave Drive)',
      artist: 'Retro Horizon Crew',
      duration: '06:12',
      url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
    },
    {
      title: 'M Sport Symphony (Overdrive Beats)',
      artist: 'GTR Club Beats',
      duration: '07:05',
      url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
    },
    {
      title: 'Copacabana Coasting (Midnight Chill)',
      artist: 'Lofi Waves',
      duration: '05:02',
      url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
    },
    {
      title: 'Oversteer (Phonk Velocity)',
      artist: 'Drift Horizon Collective',
      duration: '06:03',
      url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
    }
  ];

  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(372);
  const [musicVolume, setMusicVolume] = useState<number>(0.8);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Dual Media Control Synchronization Interface (Aparelhos Reais, Spotify e Android)
  const [mediaControlMode, setMediaControlMode] = useState<'simulator' | 'spotify' | 'android'>('android');
  
  // Real Spotify API pairing credentials & token state
  const [spotifyClientId, setSpotifyClientId] = useState<string>(() => localStorage.getItem('spotify_client_id') || '4ee415dbd09f4dd79e49339e1ff9e8be'); // Default demo sandbox client ID
  const [spotifyToken, setSpotifyToken] = useState<string>(() => localStorage.getItem('spotify_access_token') || '');
  const [spotifyTrackName, setSpotifyTrackName] = useState<string>('Nenhuma Música Ativa');
  const [spotifyArtist, setSpotifyArtist] = useState<string>('Abra o Spotify no Celular');
  const [spotifyAlbumArt, setSpotifyAlbumArt] = useState<string>('');
  const [spotifyProgress, setSpotifyProgress] = useState<number>(0);
  const [spotifyDuration, setSpotifyDuration] = useState<number>(300);
  const [spotifyIsPlaying, setSpotifyIsPlaying] = useState<boolean>(false);
  const [spotifyError, setSpotifyError] = useState<string>('');
  const [showSpotifyConfig, setShowSpotifyConfig] = useState<boolean>(false);
  const [spotifyTargetTokenInput, setSpotifyTargetTokenInput] = useState<string>('');

  // Android Native System Synchronization properties (Real Android OS controls)
  const [androidTrackName, setAndroidTrackName] = useState<string>('Sem Música no Android');
  const [androidArtist, setAndroidArtist] = useState<string>('Toque algo em seu aparelho');
  const [androidAlbum, setAndroidAlbum] = useState<string>('Reprodutor do Sistema');
  const [androidIsPlaying, setAndroidIsPlaying] = useState<boolean>(false);
  const [androidProgress, setAndroidProgress] = useState<number>(0);
  const [androidDuration, setAndroidDuration] = useState<number>(200);
  const [androidLogState, setAndroidLogState] = useState<string>('Aparelho Android pronto.');
  const [androidMacroDroidId, setAndroidMacroDroidId] = useState<string>(() => localStorage.getItem('android_macrodroid_id') || '');
  const [androidMethod, setAndroidMethod] = useState<'poll' | 'macrodroid'>('poll');

  // Simulator pairing device specific customization
  const [pairedDeviceName, setPairedDeviceName] = useState<string>('Celular de Carioca');
  const [pairedDeviceBattery, setPairedDeviceBattery] = useState<number>(92);
  const [pulseWaveConnection, setPulseWaveConnection] = useState<boolean>(false);

  // Use refs to extract props/state dependencies from the high frequency animation loop
  const speedRef = useRef(sensors.speed);
  const directionRef = useRef(directionAngle);
  const gpsStatusRef = useRef(gpsStatus);

  useEffect(() => {
    speedRef.current = sensors.speed;
  }, [sensors.speed]);

  useEffect(() => {
    directionRef.current = directionAngle;
  }, [directionAngle]);

  useEffect(() => {
    gpsStatusRef.current = gpsStatus;
  }, [gpsStatus]);

  // Real-time device physical GPS tracker
  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus('blocked');
      return;
    }

    const successHandler = (position: GeolocationPosition) => {
      const { latitude, longitude, speed } = position.coords;
      setCoords({ lat: latitude, lng: longitude });
      setGpsStatus('active');
      if (speed !== null && speed >= 0) {
        setRealSpeed(Math.round(speed * 3.6)); // m/s to km/h
      }
    };

    const errorHandler = (err: GeolocationPositionError) => {
      console.warn("GPS Access Error or Denied:", err.message);
      // Don't crash, keep default coordinates as fallback but mark state
      setGpsStatus('blocked');
    };

    // Immediate initial lock
    navigator.geolocation.getCurrentPosition(successHandler, errorHandler, {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 0
    });

    // High frequency continuous watch
    const watchId = navigator.geolocation.watchPosition(successHandler, errorHandler, {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 10000
    });

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // Calculate moving offsets and coordinates based on speed (or GPS if active)
  useEffect(() => {
    let lastTime = performance.now();
    let animationId: any;
    
    const updatePhysics = (time: number) => {
      const delta = (time - lastTime) / 1000; // in seconds
      lastTime = time;
      
      const currentSpeed = speedRef.current;
      const currentDirection = directionRef.current;
      const currentGpsStatus = gpsStatusRef.current;

      if (currentSpeed > 0) {
        // speed in km/h to scroll rate factor
        const speedFactor = currentSpeed * 1.5; 
        setMapOffset(prev => (prev + speedFactor * delta) % 1000);
        
        // Accumulate GPS drift ONLY if the real device GPS is not active
        if (currentGpsStatus !== 'active') {
          setCoords(prev => {
            // Latitude/longitude scale changes slowly based on speed
            const latOffset = (currentSpeed * 0.00000015 * Math.cos(currentDirection * Math.PI / 180)) * delta;
            const lngOffset = (currentSpeed * 0.00000018 * Math.sin(currentDirection * Math.PI / 180)) * delta;
            return {
              lat: prev.lat + latOffset,
              lng: prev.lng + lngOffset
            };
          });
        }

        // Decrease remaining distance in real-time
        setDistanceRemaining(prev => {
          const nextDist = prev - (currentSpeed * delta / 3600); // km/s
          return nextDist > 0.05 ? nextDist : 14.8; // cycle loop
        });
      }
      
      animationId = requestAnimationFrame(updatePhysics);
    };

    animationId = requestAnimationFrame(updatePhysics);
    return () => cancelAnimationFrame(animationId);
  }, []); // Stable loop, runs once on mount!

  // Sync audio node volume
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = musicVolume;
  }, [musicVolume]);

  // Handle active music play and pause state transitions
  useEffect(() => {
    if (mediaControlMode !== 'simulator') return;
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.play().catch(err => {
        console.warn("Autoplay was blocked by browser permissions until user interaction:", err);
        setIsPlaying(false);
      });
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, trackIndex, mediaControlMode]);

  // Rev-match / pitch shift beats dynamically with car engine RPM CAN-bus telemetry
  useEffect(() => {
    if (mediaControlMode !== 'simulator') return;
    if (!audioRef.current || !isPlaying) return;
    const baseRate = 0.95;
    const extraRate = (sensors.rpm / 8000) * 0.4;
    const calculatedRate = Math.min(1.8, Math.max(0.8, baseRate + extraRate));
    audioRef.current.playbackRate = calculatedRate;
  }, [sensors.rpm, isPlaying, mediaControlMode]);

  // Hook into device lock screens, standard car dashboard bluetooth controllers and steering wheels
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    const currentTrack = playlist[trackIndex];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: mediaControlMode === 'spotify' 
        ? spotifyTrackName 
        : mediaControlMode === 'android' 
          ? androidTrackName 
          : currentTrack.title,
      artist: mediaControlMode === 'spotify' 
        ? spotifyArtist 
        : mediaControlMode === 'android' 
          ? androidArtist 
          : currentTrack.artist,
      album: mediaControlMode === 'android' ? androidAlbum : 'Automotive Sync OS',
      artwork: [
        { src: mediaControlMode === 'spotify' && spotifyAlbumArt ? spotifyAlbumArt : 'https://images.unsplash.com/photo-1614680376593-902f74fa0d41?auto=format&fit=crop&w=256&h=256&q=80', sizes: '256x256', type: 'image/jpeg' }
      ]
    });

    navigator.mediaSession.playbackState = (mediaControlMode === 'spotify' ? spotifyIsPlaying : mediaControlMode === 'android' ? androidIsPlaying : isPlaying) ? 'playing' : 'paused';

    try {
      navigator.mediaSession.setActionHandler('play', () => {
        if (mediaControlMode === 'spotify') {
          controlSpotify('play');
        } else if (mediaControlMode === 'android') {
          controlAndroid('play');
        } else {
          setIsPlaying(true);
        }
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (mediaControlMode === 'spotify') {
          controlSpotify('pause');
        } else if (mediaControlMode === 'android') {
          controlAndroid('pause');
        } else {
          setIsPlaying(false);
        }
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (mediaControlMode === 'spotify') {
          controlSpotify('next');
        } else if (mediaControlMode === 'android') {
          controlAndroid('next');
        } else {
          setTrackIndex(prev => (prev + 1) % playlist.length);
        }
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (mediaControlMode === 'spotify') {
          controlSpotify('previous');
        } else if (mediaControlMode === 'android') {
          controlAndroid('previous');
        } else {
          setTrackIndex(prev => (prev - 1 + playlist.length) % playlist.length);
        }
      });
    } catch (e) {
      console.warn("Media session action handler subscription error:", e);
    }
  }, [trackIndex, isPlaying, mediaControlMode, spotifyTrackName, spotifyArtist, spotifyAlbumArt, spotifyIsPlaying, androidTrackName, androidArtist, androidAlbum, androidIsPlaying]);

  // Spotify hash access token detection on mount
  useEffect(() => {
    if (window.location.hash) {
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash);
      const token = params.get('access_token');
      if (token) {
        setSpotifyToken(token);
        localStorage.setItem('spotify_access_token', token);
        setMediaControlMode('spotify');
        // Clear hash securely so the user doesn't see credentials cluttering address bar
        window.history.pushState("", document.title, window.location.pathname + window.location.search);
        
        // Trigger brief visual connection confirmation flash!
        setPulseWaveConnection(true);
        setTimeout(() => setPulseWaveConnection(false), 3000);
      }
    }
  }, []);

  // Polling Spotify Web API Playback Status of User's real physical Smartphone
  useEffect(() => {
    if (mediaControlMode !== 'spotify' || !spotifyToken) return;

    let pollInterval: any;

    const fetchSpotifyState = async () => {
      try {
        const res = await fetch('https://api.spotify.com/v1/me/player', {
          headers: {
            'Authorization': `Bearer ${spotifyToken}`,
            'Accept': 'application/json'
          }
        });

        if (res.status === 204) {
          // Connected, but Spotify is completely idle on all devices
          setSpotifyTrackName('Spotify em Espera');
          setSpotifyArtist('Sem reprodução ativa no aparelho');
          setSpotifyIsPlaying(false);
          setSpotifyAlbumArt('');
          return;
        }

        if (res.status === 401) {
          // Token expired, clear gracefully
          setSpotifyToken('');
          localStorage.removeItem('spotify_access_token');
          setSpotifyError('Sessão expirada. Por favor, conecte novamente.');
          return;
        }

        if (!res.ok) {
          throw new Error('Falha de resposta ao carregar telemetria de mídia');
        }

        const data = await res.json();
        if (data && data.item) {
          setSpotifyTrackName(data.item.name);
          setSpotifyArtist(data.item.artists.map((art: any) => art.name).join(', '));
          setSpotifyAlbumArt(data.item.album.images[0]?.url || '');
          setSpotifyProgress(Math.floor(data.progress_ms / 1000));
          setSpotifyDuration(Math.floor(data.item.duration_ms / 1000));
          setSpotifyIsPlaying(data.is_playing);
          setSpotifyError('');
        }
      } catch (err: any) {
        console.warn('Erro ao pollar status real da música do celular:', err);
        // Do not spam user, just catch gracefully
      }
    };

    const runPoll = () => {
      fetchSpotifyState().catch(console.error);
    };

    runPoll();
    pollInterval = setInterval(runPoll, 2000); // Poll every 2 seconds for ultra reactive sync

    return () => clearInterval(pollInterval);
  }, [mediaControlMode, spotifyToken]);

  // Polling Android Native Media Broadcast Status
  useEffect(() => {
    if (mediaControlMode !== 'android') return;

    let pollInterval: any;

    const fetchAndroidState = async () => {
      try {
        const res = await fetch('/api/android/media');
        if (res.ok) {
          const data = await res.json();
          // If the values are empty/disconnected, populate with a nice default instruction guide
          if (data.title === "Android Desconectado") {
            setAndroidTrackName('Em Espera de Áudio');
            setAndroidArtist('Toque qualquer música no celular');
          } else {
            setAndroidTrackName(data.title || 'Sem Mídia Ativa');
            setAndroidArtist(data.artist || 'Aparelho Android');
          }
          setAndroidAlbum(data.album || 'Reprodutor do Sistema');
          setAndroidIsPlaying(!!data.isPlaying);
          setAndroidProgress(Number(data.progress) || 0);
          setAndroidDuration(Number(data.duration) || 240);
        }
      } catch (err) {
        console.warn('Erro ao carregar telemetria Android:', err);
      }
    };

    fetchAndroidState();
    pollInterval = setInterval(fetchAndroidState, 1500); // 1.5s reactive polling rate

    return () => clearInterval(pollInterval);
  }, [mediaControlMode]);

  // Sends state update or remote command emulation back to the Android OS listener
  const controlAndroid = async (action: 'play' | 'pause' | 'next' | 'previous' | 'volume', payload?: any) => {
    setPulseWaveConnection(true);
    setTimeout(() => setPulseWaveConnection(false), 600);

    // 1. Update native MediaSession of WebView (will trigger standard Bluetooth button state feedback)
    if ('mediaSession' in navigator) {
      try {
        if (action === 'play') {
          navigator.mediaSession.playbackState = 'playing';
          setAndroidIsPlaying(true);
        } else if (action === 'pause') {
          navigator.mediaSession.playbackState = 'paused';
          setAndroidIsPlaying(false);
        }
      } catch (_) {}
    }

    // 2. Transmit the command to our server's internal command queue
    try {
      await fetch('/api/android/media/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: action })
      });
      setAndroidLogState(`Comando de controle [${action.toUpperCase()}] postado na fila local do servidor.`);
    } catch (e) {
      console.warn('Falha ao enviar comando para a fila do servidor:', e);
    }

    // 3. Direct MacroDroid Trigger integration if enabled
    if (androidMethod === 'macrodroid' && androidMacroDroidId) {
      try {
        setAndroidLogState(`Iniciando Webhook MacroDroid remota [${action}]...`);
        // We trigger standard identifiers that they can set up easily
        const macroHookUrl = `https://trigger.macrodroid.com/${androidMacroDroidId}/media-${action}`;
        fetch(macroHookUrl, { mode: 'no-cors' }); // no-cors is perfect for fire-and-forget background triggers
        setAndroidLogState(`Disparado Cloud Webhook: media-${action} para ID ${androidMacroDroidId.substring(0, 5)}...`);
      } catch (err) {
        console.warn('Erro ao chamar webhook MacroDroid:', err);
      }
    }

    // 4. Transmit state to the central local Server Memory so any connected Android client/Intent controller displays & syncs it
    try {
      let isPlayingNext = androidIsPlaying;
      let nextProgress = androidProgress;
      let titleNext = androidTrackName;
      let artistNext = androidArtist;

      if (action === 'play') isPlayingNext = true;
      if (action === 'pause') isPlayingNext = false;
      if (action === 'next') {
        nextProgress = 0;
        titleNext = "Avançar Música";
        artistNext = "Direcionando comando no Android...";
      }
      if (action === 'previous') {
        nextProgress = 0;
        titleNext = "Voltar Música";
        artistNext = "Direcionando comando no Android...";
      }

      await fetch('/api/android/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: titleNext,
          artist: artistNext,
          isPlaying: isPlayingNext,
          progress: nextProgress,
        })
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Command transmitter helper to synchronize mobile device actions using Spotify Connect
  const controlSpotify = async (action: 'play' | 'pause' | 'next' | 'previous' | 'volume', payload?: any) => {
    if (!spotifyToken) return;
    
    // Quick visual pulse to show command transmitting to phone in the air
    setPulseWaveConnection(true);
    setTimeout(() => setPulseWaveConnection(false), 800);

    try {
      let url = 'https://api.spotify.com/v1/me/player';
      let method = 'PUT';

      switch (action) {
        case 'play':
          url += '/play';
          break;
        case 'pause':
          url += '/pause';
          break;
        case 'next':
          url += '/next';
          method = 'POST';
          break;
        case 'previous':
          url += '/previous';
          method = 'POST';
          break;
        case 'volume':
          url += `/volume?volume_percent=${Math.round(payload * 100)}`;
          break;
      }

      await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${spotifyToken}`,
          'Content-Type': 'application/json'
        }
      });

      // Fetch immediate status update to make UI feedback feel instant
      setTimeout(async () => {
        const res = await fetch('https://api.spotify.com/v1/me/player', {
          headers: { 'Authorization': `Bearer ${spotifyToken}` }
        });
        if (res.ok && res.status !== 204) {
          const data = await res.json();
          if (data && data.item) {
            setSpotifyTrackName(data.item.name);
            setSpotifyArtist(data.item.artists.map((art: any) => art.name).join(', '));
            setSpotifyAlbumArt(data.item.album.images[0]?.url || '');
            setSpotifyProgress(Math.floor(data.progress_ms / 1000));
            setSpotifyDuration(Math.floor(data.item.duration_ms / 1000));
            setSpotifyIsPlaying(data.is_playing);
          }
        }
      }, 350);
    } catch (err) {
      console.error('Falha ao comandar mídia remota Spotify:', err);
    }
  };

  // Spotify implicit oauth url trigger
  const handleConnectSpotify = () => {
    if (!spotifyClientId) {
      alert('Insira uma Client ID de Desenvolvedor Spotify válida primeiro.');
      return;
    }
    localStorage.setItem('spotify_client_id', spotifyClientId);
    
    const scopes = encodeURIComponent('user-read-playback-state user-modify-playback-state user-read-currently-playing');
    const redirectUri = encodeURIComponent(window.location.origin + '/');
    const authUrl = `https://accounts.spotify.com/authorize?client_id=${spotifyClientId}&response_type=token&redirect_uri=${redirectUri}&scope=${scopes}`;
    
    // Open in standard redirect or pop up
    window.location.href = authUrl;
  };

  const handleDisconnectSpotify = () => {
    setSpotifyToken('');
    localStorage.removeItem('spotify_access_token');
    setMediaControlMode('simulator');
  };

  // In-Dashboard Navigation Controls (Real GPS Centering)
  const recenterOnGps = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setGpsStatus('active');
        },
        (err) => {
          console.warn("Could not fetch precise GPS center:", err.message);
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const clearRoute = () => {
    setCustomDestination('');
    setGeocodeQuery('');
  };

  const searchCustomDestination = (e: React.FormEvent) => {
    e.preventDefault();
    const query = geocodeQuery.trim().toLowerCase();
    if (!query) return;

    let targetCoords = { lat: -22.906846, lng: -43.172896 }; // Default Copacabana region
    
    if (query.includes('paulista')) {
      targetCoords = { lat: -23.561414, lng: -46.655881 };
    } else if (query.includes('congonhas')) {
      targetCoords = { lat: -23.627253, lng: -46.656201 };
    } else if (query.includes('copacabana')) {
      targetCoords = { lat: -22.971177, lng: -43.185614 };
    } else if (query.includes('ipanema')) {
      targetCoords = { lat: -22.983637, lng: -43.204554 };
    } else if (query.includes('maracana') || query.includes('maracanã')) {
      targetCoords = { lat: -22.912108, lng: -43.230156 };
    } else if (query.includes('santos dumont')) {
      targetCoords = { lat: -22.910376, lng: -43.163134 };
    } else if (query.includes('centro')) {
      targetCoords = { lat: -22.903539, lng: -43.179379 };
    } else {
      // Simulate drift near initial coordinates to move the map
      const randomLat = coords.lat + (Math.random() - 0.5) * 0.08;
      const randomLng = coords.lng + (Math.random() - 0.5) * 0.08;
      targetCoords = { lat: randomLat, lng: randomLng };
    }

    setCoords(targetCoords);
    setCustomDestination(geocodeQuery);
    setGeocodeQuery('');
    setDistanceRemaining(8.5 + Math.random() * 12);
    setShowAddressAlert(true);
    setTimeout(() => setShowAddressAlert(false), 3500);
  };

  const addReportedHazard = (type: 'police' | 'radar' | 'accident' | 'jam') => {
    const labels = {
      police: '👮 Polícia reportada',
      radar: '📸 Radar Móvel',
      accident: '⚠️ Acidente na via',
      jam: '🚗 Lentidão Sincronizada'
    };
    const newHz = {
      id: Date.now(),
      type,
      x: 100 + Math.random() * 250,
      y: 50 + Math.random() * 200,
      label: labels[type]
    };
    setHazards(prev => [newHz, ...prev]);
    setSelectedHazardReport(labels[type]);
    setTimeout(() => setSelectedHazardReport(null), 3000);
  };

  return (
    <div className="bg-slate-950/40 text-slate-100 rounded-2xl flex flex-col h-full min-h-[420px] overflow-hidden border border-white/5 animate-fade-in relative">
      
      {/* 1. LAUNCHER MAIN DESKTOP SHORTCUT GRID (No app is loaded yet) */}
      {activeApp === 'none' ? (
        <div className="flex-1 p-4 flex flex-col justify-between">
          <div>
            {/* CarPlay Top System Parameters Bar */}
            <div className="flex justify-between items-center bg-slate-900/80 border border-white/10 p-3 rounded-xl mb-4 text-xs font-mono">
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${connection === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500 animate-pulse'}`} />
                <span className="font-bold tracking-wider text-slate-300 text-[10px]">
                  {connection === 'connected' ? 'CAN-BUS CONECTADO' : 'OBD DESCONECTADO'}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-indigo-400 capitalize bg-indigo-950/40 px-2 rounded font-sans font-bold text-[10px]">
                  Provedor {selectedProtocol} ({connectionMode})
                </span>
              </div>
              <div className="text-slate-400 tracking-wide text-[10px]">
                <span>🚘 {selectedVehicle.split(' - ')[0]}</span>
              </div>
            </div>

            <div className="mb-2">
              <h2 className="text-sm font-bold font-display text-slate-200">Central DashX OS Launcher</h2>
              <p className="text-[11px] text-slate-500">Toque em qualquer mapa/aplicativo para rodar a simulação integrada no painel.</p>
            </div>

            {/* Launcher Bento Shortcuts Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
              
              {/* Shortcut 1: Google Maps Sim */}
              <button
                onClick={() => {
                  setMapType('satellite');
                  setActiveApp('google_maps');
                }}
                className="group relative p-3.5 rounded-xl bg-gradient-to-b from-indigo-950/40 to-slate-900 border border-indigo-900/30 text-left hover:scale-[1.02] active:scale-[0.98] transition-all overflow-hidden cursor-pointer shadow-md min-h-[105px] flex flex-col justify-between"
              >
                <div className="flex justify-between items-start">
                  <div className="p-2 rounded-lg bg-emerald-950/80 border border-emerald-500/20 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                    <Map size={18} />
                  </div>
                  <span className="text-[8px] bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded-full font-mono border border-emerald-800/30">ATIVAR GPS</span>
                </div>
                <div className="mt-2">
                  <span className="text-xs font-bold block text-slate-200">Google Maps</span>
                  <span className="text-[10px] text-slate-500 block leading-tight">Mapa virtual inteligente</span>
                </div>
              </button>

              {/* Shortcut 2: Waze Live */}
              <button
                onClick={() => {
                  setMapType('traffic');
                  setActiveApp('waze');
                }}
                className="group relative p-3.5 rounded-xl bg-gradient-to-b from-teal-950/40 to-slate-900 border border-teal-900/30 text-left hover:scale-[1.02] active:scale-[0.98] transition-all overflow-hidden cursor-pointer shadow-md min-h-[105px] flex flex-col justify-between"
              >
                <div className="flex justify-between items-start">
                  <div className="p-2 rounded-lg bg-cyan-950 border border-cyan-500/20 text-cyan-400 group-hover:bg-cyan-500 group-hover:text-white transition-all">
                    <Radio size={18} />
                  </div>
                  <span className="text-[8px] bg-cyan-950 text-cyan-400 px-1.5 py-0.5 rounded-full font-mono border border-cyan-800/30">TRAFEGO ATIVO</span>
                </div>
                <div className="mt-2">
                  <span className="text-xs font-bold block text-slate-200">Waze Tráfego</span>
                  <span className="text-[10px] text-slate-500 block leading-tight">Simulação de radar & alertas</span>
                </div>
              </button>

              {/* Shortcut 3: Spotify Auto */}
              <button
                onClick={() => setActiveApp('spotify')}
                className="group relative p-3.5 rounded-xl bg-gradient-to-b from-slate-950 to-slate-900 border border-emerald-950/40 text-left hover:scale-[1.02] active:scale-[0.98] transition-all overflow-hidden cursor-pointer shadow-md min-h-[105px] flex flex-col justify-between"
              >
                <div className="flex justify-between items-start">
                  <div className="p-2 rounded-lg bg-green-950/80 border border-green-500/20 text-green-500 group-hover:bg-green-500 group-hover:text-slate-950 transition-all">
                    <Music size={18} />
                  </div>
                  <span className="text-[8px] bg-slate-950 text-slate-500 px-1.5 py-0.5 rounded-full font-mono border border-white/5">AUTO BEATS</span>
                </div>
                <div className="mt-2">
                  <span className="text-xs font-bold block text-slate-200">Spotify Car Beats</span>
                  <span className="text-[10px] text-slate-500 block leading-tight font-mono">RPM sync: {(sensors.rpm / 60).toFixed(0)}Hz</span>
                </div>
              </button>

              {/* Shortcut 5: Diagnósticos scanner */}
              <button
                onClick={() => setActiveTab('diagnostics')}
                className="group p-3.5 rounded-xl bg-slate-900/60 border border-white/5 text-left hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer min-h-[105px] flex flex-col justify-between"
              >
                <div className="p-1.5 w-fit rounded bg-amber-950/60 text-amber-500 border border-amber-800/25">
                  <AlertTriangle size={15} />
                </div>
                <div>
                  <span className="text-xs font-bold block text-slate-200">Scanner OBD</span>
                  <span className="text-[10px] text-rose-500 font-mono font-bold block">{activeFaults.length} falhas DTC</span>
                </div>
              </button>

              {/* Shortcut 6: Co-piloto mecânico */}
              <button
                onClick={() => setActiveTab('assistant')}
                className="group p-3.5 rounded-xl bg-slate-900/60 border border-white/5 text-left hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer min-h-[105px] flex flex-col justify-between"
              >
                <div className="p-1.5 w-fit rounded bg-purple-950/60 text-purple-400 border border-purple-800/25">
                  <Cpu size={15} />
                </div>
                <div>
                  <span className="text-xs font-bold block text-slate-200">Mecânica IA</span>
                  <span className="text-[10px] text-slate-500 block">Dicas de manutenção</span>
                </div>
              </button>

              {/* Shortcut 7: Hardware */}
              <button
                onClick={() => {
                  const optBtn = document.getElementById('theme-btn-options'); 
                  if (optBtn) optBtn.click();
                }}
                className="group p-3.5 rounded-xl bg-slate-900/60 border border-white/5 text-left hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer min-h-[105px] flex flex-col justify-between"
              >
                <div className="p-1.5 w-fit rounded bg-zinc-800 text-slate-350 border border-white/10">
                  <Sliders size={15} />
                </div>
                <div>
                  <span className="text-xs font-bold block text-slate-200">Hardware & Config</span>
                  <span className="text-[10px] text-slate-500 block font-mono">BaudRate: USB-BT</span>
                </div>
              </button>

              {/* Shortcut 8: TPMS */}
              <button
                onClick={() => {}}
                className="group p-3.5 rounded-xl bg-slate-900/60 border border-white/5 text-left hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer min-h-[105px] flex flex-col justify-between"
              >
                <div className="p-1.5 w-fit rounded bg-indigo-950/50 text-indigo-400 border border-indigo-900/20">
                  <Layers size={15} />
                </div>
                <div>
                  <span className="text-xs font-bold block text-slate-200">Pneus / TPMS</span>
                  <span className="text-[10px] text-emerald-400 block font-mono">{sensors.tireFL.toFixed(0)} | {sensors.tireFR.toFixed(0)} psi</span>
                </div>
              </button>

            </div>
          </div>

          <div className="border-t border-white/5 pt-3 p-4 flex justify-between items-center text-[10px] text-slate-500 font-mono">
            <span>DASHX AUTOMOTIVE OS V1.2</span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              SISTEMA STANDALONE PRONTO
            </span>
          </div>
        </div>
      ) : (
        /* 2. SPLIT SCREEN LAYOUT WITH CHOSEN ACTIVE APP ON THE LEFT AND PHYSICAL TELEMETRY BAR ON THE RIGHT */
        <div className="flex-1 flex flex-col md:flex-row h-full">
          
          {/* LEFT CONTENT AREA: THE EMBEDDED INTEGRATED APPLICATION */}
          <div className="flex-1 flex flex-col border-r border-white/5 min-h-[300px]">
            {/* Split Top Navigation Controller */}
            <div className="bg-slate-950/95 border-b border-white/5 px-4 py-2 flex items-center justify-between z-15">
              <button
                onClick={() => setActiveApp('none')}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-slate-900 border border-white/10 hover:bg-slate-800 transition-all text-xs font-bold text-slate-350 cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Menu Apps</span>
              </button>

              <div className="flex items-center gap-2 text-xs font-mono">
                {activeApp === 'google_maps' && <strong className="text-emerald-400 flex items-center gap-1">🧭 GOOGLE MAPS GPS <span className="text-[10px] bg-emerald-950/80 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-800/40 font-mono">{gpsStatus === 'active' ? 'GPS REAL ATIVO' : 'GPS STANDBY'}</span></strong>}
                {activeApp === 'waze' && <strong className="text-cyan-400 flex items-center gap-1">🚙 WAZE TRÁFEGO <span className="text-[10px] bg-cyan-950/80 text-cyan-300 px-1.5 py-0.2 rounded border border-cyan-800/40 font-mono">{gpsStatus === 'active' ? 'OBD-GPS EMULADO' : 'GPS STANDBY'}</span></strong>}
                {activeApp === 'spotify' && <strong className="text-green-500">SPOTIFY CAR SYNC BEATS</strong>}
              </div>

              {/* Launcher internal controls - no external redirects! */}
              <div className="flex gap-1.5">
                {(activeApp === 'google_maps' || activeApp === 'waze') && (
                  <>
                    <button
                      onClick={recenterOnGps}
                      className="flex items-center gap-1 px-2.5 py-1 bg-indigo-950 hover:bg-indigo-900 border border-indigo-700/40 text-indigo-300 rounded text-[10px] font-bold transition-all cursor-pointer"
                      title="Sintonizar e centralizar o mapa com o GPS físico do seu dispositivo"
                    >
                      <Compass size={11} className="animate-spin" style={{ animationDuration: '4s' }} />
                      <span>Focar GPS Físico</span>
                    </button>
                    {customDestination && (
                      <button
                        onClick={clearRoute}
                        className="flex items-center gap-1 px-2.5 py-1 bg-red-950/30 hover:bg-red-950/60 border border-red-900/40 text-red-400 rounded text-[10px] font-bold transition-all cursor-pointer"
                        title="Limpar rota atual e voltar para visualização livre"
                      >
                        <span>Limpar Rota</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* LIVE INSTALLED APPLICATION IFRAME / WIDGET INJECTOR */}
            <div className="flex-1 relative bg-[#090b11] overflow-hidden flex flex-col">
              
              {/* INTERACTIVE DIGITAL GPS SIMULATOR (Satisfies removing real google scripts API constraints) */}
              {(activeApp === 'google_maps' || activeApp === 'waze') && (
                <div className="flex-1 flex flex-col h-full relative">
                  
                  {/* Map Search bar overlay */}
                  <form onSubmit={searchCustomDestination} className="p-2 bg-slate-950/80 border-b border-white/5 flex gap-2 z-15 relative">
                    <div className="relative flex-1">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        value={geocodeQuery}
                        onChange={(e) => setGeocodeQuery(e.target.value)}
                        placeholder="Navegar para (Digite ex: Av. Paulista, Copacabana, Congonhas)..."
                        className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 pl-8 py-1.2 text-[11px] text-white focus:outline-none focus:border-indigo-500 font-sans"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-3 py-1 bg-indigo-600 font-bold hover:bg-indigo-500 active:scale-95 transition-all rounded text-[11px] cursor-pointer"
                    >
                      Traçar Rota
                    </button>
                  </form>

                  {/* Geolocation success alert bar */}
                  {showAddressAlert && (
                    <div className="absolute top-12 left-4 right-4 bg-indigo-950/95 border border-indigo-500/40 text-indigo-300 p-2.5 rounded-xl text-xs z-25 flex items-center gap-2 shadow-2xl animate-fade-in">
                      <CheckCircle size={14} className="text-indigo-400 shrink-0" />
                      <div>
                        Roteando para <strong className="text-white">{customDestination}</strong>.
                        <div className="text-[10px] text-slate-400">Calculando trajeto em tempo real de seu GPS físico • Tempo estimado: <span className="text-emerald-400 font-bold">{(distanceRemaining * 1.5).toFixed(0)} min</span>.</div>
                      </div>
                    </div>
                  )}

                  {/* Live reported toast warning widget (Waze specific) */}
                  {selectedHazardReport && (
                    <div className="absolute bottom-14 left-4 bg-amber-950/95 border border-amber-600/30 text-amber-300 p-2 rounded-lg text-[10px] z-25 flex items-center gap-1.5 shadow-xl font-mono">
                      <AlertCircle size={12} className="text-amber-500" />
                      <span>{selectedHazardReport} adicionado no mapa de tráfego!</span>
                    </div>
                  )}

                  {/* REAL-TIME EMULATED INTERACTIVE MAP ENGINE (Loads authentic map view for typed addresses) */}
                  <div className="flex-1 relative overflow-hidden bg-[#0c0f1d] select-none">
                    
                    {/* Live Interactive Iframe Map (Listens to searched address, zoom & mapType updates) */}
                    <iframe
                      width="100%"
                      height="100%"
                      frameBorder="0"
                      src={activeApp === 'waze'
                        ? `https://embed.waze.com/iframe?zoom=${mapZoom - 3}&lat=${coords.lat}&lon=${coords.lng}&pin=1`
                        : customDestination 
                          ? `https://maps.google.com/maps?saddr=${coords.lat},${coords.lng}&daddr=${encodeURIComponent(customDestination)}&t=${mapType === 'satellite' ? 'k' : 'm'}&z=${mapZoom}&output=embed`
                          : `https://maps.google.com/maps?q=${coords.lat},${coords.lng}&t=${mapType === 'satellite' ? 'k' : 'm'}&z=${mapZoom}&output=embed`
                      }
                      className="w-full h-full border-0 absolute inset-0 z-0 opacity-90 hover:opacity-100 transition-opacity animate-fade-in"
                      title="Real-Time Emulated Map View"
                      allowFullScreen
                    ></iframe>

                    {/* SEMI-TRANSPARENT HUD OVERLAYS WITH POINT-EVENTS DESIGNS */}
                    
                    {/* COMPASS ARROW & MOVING PIN LAYER (Stays as CarPlay indicator on top) */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-15 pointer-events-none scale-90">
                      {/* Interactive Vehicle Marker Pin */}
                      <div className="relative flex items-center justify-center">
                        <div className="absolute w-12 h-12 bg-indigo-500/20 rounded-full animate-ping" />
                        
                        {/* Realistic navigation pointer */}
                        <div 
                          className="w-8 h-8 rounded-full bg-indigo-650/90 border-2 border-white flex items-center justify-center shadow-lg transition-transform duration-300 shadow-indigo-950/80"
                          style={{ transform: `rotate(${directionAngle - 45}deg)` }}
                        >
                          <Navigation size={15} className="text-white fill-white transform rotate-45" />
                        </div>
                      </div>

                      <span className="mt-2 text-[8px] bg-black/95 border border-white/10 text-white font-mono font-bold px-1.5 py-0.5 rounded shadow">
                        {gpsStatus === 'active' ? 'GPS FÍSICO ATIVO' : 'GPS STANDBY'}
                      </span>
                    </div>

                    {/* HUD TURN CARD NAVIGATION DIRECTIONS OVERLAY */}
                    <div className="absolute top-4 left-4 bg-slate-950/90 border border-white/10 p-3 rounded-xl max-w-xs font-sans text-xs z-10 shadow-2xl pointer-events-none">
                      <div className="flex gap-2 items-start">
                        <div className="p-1.5 bg-emerald-950 text-emerald-400 rounded-lg border border-emerald-800/40 shrink-0">
                          <Navigation size={12} className="transform rotate-180" />
                        </div>
                        <div>
                          <p className="text-slate-400 tracking-wider text-[8px] uppercase font-mono font-semibold">Console integrado</p>
                          <h4 className="text-white text-xs font-bold mt-0.5">
                            {customDestination ? 'Rota Ativa' : 'Navegação Livre'}
                          </h4>
                          <p className="text-emerald-400 text-[10px] font-semibold leading-tight">
                            {customDestination ? customDestination : 'Aguardando inserção de destino...'}
                          </p>
                          
                          <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-white/5 text-[9px] text-slate-400 font-mono">
                            <span>Vel Speed: <strong className="text-white">{realSpeed !== null ? `${realSpeed} km/h` : `${sensors.speed} km/h`}</strong></span>
                            <span>Arrefecimento: <strong className="text-rose-450">{sensors.coolantTemp}°C</strong></span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* WAZE SPECIFIC HAZARD REPORTING PANEL BAR */}
                    {activeApp === 'waze' && (
                      <div className="absolute bottom-4 left-4 bg-slate-950/95 border border-white/15 px-3 py-1.5 rounded-xl z-15 shadow-xl max-w-sm flex items-center gap-2 pointer-events-auto">
                        <span className="text-[8px] font-mono font-bold text-slate-400 uppercase mr-1">Alertar:</span>
                        <button
                          onClick={() => addReportedHazard('police')}
                          className="px-2 py-0.5 bg-blue-900/60 hover:bg-blue-800 rounded border border-blue-700/30 text-[9px] font-bold font-mono text-white transition-all cursor-pointer whitespace-nowrap"
                        >
                          👮 Polícia
                        </button>
                        <button
                          onClick={() => addReportedHazard('radar')}
                          className="px-2 py-0.5 bg-red-950/60 hover:bg-red-800 rounded border border-red-700/30 text-[9px] font-bold font-mono text-white transition-all cursor-pointer whitespace-nowrap"
                        >
                          📸 Radar
                        </button>
                        <button
                          onClick={() => addReportedHazard('accident')}
                          className="px-2 py-0.5 bg-amber-950/60 hover:bg-amber-800 rounded border border-amber-700/30 text-[9px] font-bold font-mono text-white transition-all cursor-pointer whitespace-nowrap"
                        >
                          ⚠️ Acidente
                        </button>
                      </div>
                    )}

                    {/* MAP ZOOM & VISIBILITY TOGGLE PANEL CONTROLS */}
                    <div className="absolute right-4 top-4 flex flex-col gap-1.5 z-10 pointer-events-auto select-none">
                      <button 
                        onClick={() => setMapZoom(prev => Math.min(21, prev + 1))}
                        className="p-1.5 bg-slate-900/90 border border-white/10 hover:bg-slate-800 rounded text-slate-200 transition-all shadow cursor-pointer"
                        title="Mais Zoom"
                      >
                        <Plus size={12} />
                      </button>
                      <button 
                        onClick={() => setMapZoom(prev => Math.max(8, prev - 1))}
                        className="p-1.5 bg-slate-900/90 border border-white/10 hover:bg-slate-800 rounded text-slate-200 transition-all shadow cursor-pointer"
                        title="Menos Zoom"
                      >
                        <Minus size={12} />
                      </button>
                      <div className="h-px bg-white/10 my-1 font-mono" />
                      <button 
                        onClick={() => setMapType(prev => prev === 'satellite' ? 'vector' : 'satellite')}
                        className={`p-1.5 border hover:bg-slate-800 rounded transition-all shadow cursor-pointer font-bold ${mapType === 'satellite' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-900/90 border-white/10 text-slate-300'}`}
                        title="Alternar Satélite"
                      >
                        <Layers size={12} />
                      </button>
                    </div>

                  </div>

                  {/* Dynamic travel stats footer bar */}
                  <div className="bg-slate-950/95 border-t border-white/5 p-3 flex justify-between items-center text-xs font-mono text-slate-450 min-h-[44px]">
                    <span className="flex items-center gap-1">
                      <Compass size={13} className="text-slate-500" /> Rumo: {directionAngle}° {directionAngle > 45 && directionAngle < 135 ? 'Leste' : 'Norte'}
                    </span>
                    <span>Progresso: <strong className="text-emerald-400">{distanceRemaining.toFixed(1)} km restantes ({(distanceRemaining * 1.5).toFixed(0)} min)</strong></span>
                    <span className="text-[10px] text-slate-500 font-normal hidden sm:inline">Satélites: 🟢 12 Ativos</span>
                  </div>
                </div>
              )}

              {/* SPOTIFY ACTIVE APP MODULE */}
              {activeApp === 'spotify' && (
                <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between bg-gradient-to-b from-[#0f111a] to-[#050608] select-none text-white animate-fade-in relative overflow-y-auto">
                  
                  {/* Hidden physical emulation local audio element */}
                  <audio
                    ref={audioRef}
                    src={playlist[trackIndex].url}
                    preload="auto"
                    onTimeUpdate={(e) => {
                      setCurrentTime(e.currentTarget.currentTime);
                    }}
                    onLoadedMetadata={(e) => {
                      setDuration(e.currentTarget.duration || 300);
                    }}
                    onEnded={() => {
                      setTrackIndex(prev => (prev + 1) % playlist.length);
                    }}
                  />

                  {/* MEDIA CONTROLS NAVIGATION TABS */}
                  <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-green-950/80 rounded-lg border border-green-500/30 text-green-400">
                        <Music size={14} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold tracking-tight text-white uppercase font-sans">Sincronização de Áudio</h3>
                        <p className="text-[9px] text-slate-500 font-mono">Pareamento entre Celular e Console</p>
                      </div>
                    </div>

                    {/* SELECTOR TOGGLE CONTROLS */}
                    <div className="flex bg-slate-900/90 border border-white/10 p-1 rounded-lg shrink-0 flex-wrap justify-center sm:justify-start gap-1">
                      <button
                        onClick={() => setMediaControlMode('android')}
                        className={`flex items-center justify-center gap-1.5 px-3 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${mediaControlMode === 'android' ? 'bg-[#a4c639] text-slate-950 font-extrabold shadow' : 'text-slate-400 hover:text-white'}`}
                      >
                        <span className="w-1.5 h-1.5 bg-[#a4c639] rounded-full animate-ping shrink-0" />
                        <span>Android Nativo (Sistema/Som)</span>
                      </button>
                      <button
                        onClick={() => setMediaControlMode('simulator')}
                        className={`flex items-center justify-center gap-1.5 px-3 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${mediaControlMode === 'simulator' ? 'bg-indigo-650 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                      >
                        <Smartphone size={11} />
                        <span>Celular Pareado (Bluetooth)</span>
                      </button>
                      <button
                        onClick={() => setMediaControlMode('spotify')}
                        className={`flex items-center justify-center gap-1.5 px-3 py-1 rounded text-[10px] font-bold transition-all cursor-pointer relative ${mediaControlMode === 'spotify' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                      >
                        <span>Spotify Real Link (Web API)</span>
                      </button>
                    </div>
                  </div>

                  {/* MAIN MULTI-TAB DISPLAY BLOCK */}
                  <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-5 items-stretch mt-3.5 min-h-0">
                    
                    {/* LEFT CONTAINER: Cockpit Audio Player Dashboard Panel (Spans 3 cols) */}
                    <div className="lg:col-span-3 flex flex-col justify-between bg-slate-950/45 border border-white/5 p-4 rounded-2xl relative">
                      
                      {/* Token feedback pulse flash overlay */}
                      {pulseWaveConnection && (
                        <div className="absolute inset-0 bg-indigo-600/15 border border-indigo-500/20 rounded-2xl z-20 pointer-events-none flex items-center justify-center animate-pulse">
                          <div className="text-[11px] font-mono font-black text-indigo-400 bg-slate-950 px-3 py-1.5 rounded border border-indigo-500/30 shadow-2xl uppercase tracking-widest flex items-center gap-1">
                            <Wifi size={12} className="animate-bounce" />
                            Sincronizando Sinal Mídia...
                          </div>
                        </div>
                      )}

                      {/* Header title */}
                      <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 pb-2 border-b border-white/5">
                        <span className="flex items-center gap-1.5 text-[9px] uppercase font-bold tracking-widest text-[#1db954]">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#1db954] animate-ping" />
                          COCKPIT SOUND RECEIVER
                        </span>
                        <span>CAN-AUDIO CONSOLE PORT: 3000</span>
                      </div>

                      {/* Content Layout */}
                      {mediaControlMode === 'android' ? (
                        /* NATIVE ANDROID INTEGRATION DISPLAY */
                        <div className="space-y-4 my-2.5">
                          <div className="flex gap-4 items-center flex-col sm:flex-row">
                            {/* Android Mascot/Icon Visualizer Disc */}
                            <div className="relative w-28 h-28 rounded-full bg-slate-950 border border-white/10 shadow-2xl flex items-center justify-center overflow-hidden shrink-0">
                              <div 
                                className={`absolute inset-1.5 rounded-full bg-green-950/80 flex items-center justify-center border-4 border-[#a4c639]/45 ${androidIsPlaying ? 'animate-spin' : ''}`} 
                                style={{ animationDuration: '4s' }}
                              >
                                <svg className="w-12 h-12 text-[#a4c639] shrink-0" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M17.523 15.3414C17.523 16.29 16.748 17.065 15.7994 17.065H8.20059C7.252 17.065 6.47702 16.29 6.47702 15.3414V10.1586C6.47702 9.21 7.252 8.435 8.20059 8.435H15.7994C16.748 8.435 17.523 9.21 17.523 10.1586V15.3414ZM15.97 4.152l1.623-2.822a.576.576 0 0 0-.21-.784.577.577 0 0 0-.786.21l-1.636 2.846A9.456 9.456 0 0 0 12 3a9.456 9.456 0 0 0-3.172.56L7.191 1.714a.577.577 0 0 0-.786-.21.576.576 0 0 0-.21.784L7.818 5.11a9.553 9.553 0 0 0-4.041 4.793h16.446a9.553 9.553 0 0 0-4.041-4.793z"/>
                                </svg>
                              </div>
                              <div className="w-3.5 h-3.5 rounded-full bg-[#121212] border-2 border-slate-900 absolute z-10" />
                            </div>

                            {/* Active metadata info */}
                            <div className="text-left space-y-1.5 flex-1 min-w-0 font-sans">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="text-[8px] tracking-widest font-mono text-[#a4c639] font-extrabold uppercase bg-green-950/40 border border-green-900/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 bg-[#a4c639] rounded-full animate-ping" />
                                  Canal de Áudio do Sistema
                                </span>
                                <span className="text-[8px] tracking-widest font-mono text-blue-400 font-extrabold uppercase bg-blue-950/45 border border-blue-900/30 px-2 py-0.5 rounded-full">
                                  Android OS Integrado
                                </span>
                              </div>
                              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white line-clamp-1">
                                {androidTrackName}
                              </h3>
                              <p className="text-xs text-slate-400 font-mono truncate">
                                {androidArtist}
                              </p>
                              <div className="text-[9px] text-slate-500 uppercase font-mono bg-slate-950/50 p-1.5 rounded border border-white/5 inline-block !mt-2">
                                App de Áudio Ativo: {androidAlbum}
                              </div>
                            </div>
                          </div>

                          {/* Sound wave spectrum */}
                          <div className="space-y-1">
                            <div className="flex items-end justify-between gap-1.5 h-12 w-full px-2">
                              {Array.from({ length: 24 }).map((_, idx) => {
                                const randomScalar = androidIsPlaying 
                                  ? Math.abs(Math.sin((idx + Date.now()/300) * 0.45)) 
                                  : 0.12;
                                const calculatedHeight = Math.max(15, randomScalar * 100);
                                return (
                                  <div
                                    key={idx}
                                    className="bg-gradient-to-t from-emerald-650 to-[#a4c639] rounded-sm w-full transition-all duration-75"
                                    style={{ height: `${calculatedHeight}%` }}
                                  />
                                );
                              })}
                            </div>

                            {/* Scrubber bar */}
                            <div className="pt-2 flex items-center justify-between font-mono text-[9px] text-slate-500">
                              <span>{Math.floor(androidProgress / 60).toString().padStart(2, '0')}:{(Math.floor(androidProgress % 60)).toString().padStart(2, '0')}</span>
                              <div className="flex-1 mx-3 rounded-full bg-slate-800 h-1 relative overflow-hidden" title="Progresso da música no Android">
                                <div className="h-full bg-[#a4c639] rounded-full" style={{ width: `${(androidProgress / (androidDuration || 1)) * 100}%` }} />
                              </div>
                              <span>{Math.floor(androidDuration / 60).toString().padStart(2, '0')}:{(Math.floor(androidDuration % 60)).toString().padStart(2, '0')}</span>
                            </div>
                          </div>

                          {/* Android Media controller buttons */}
                          <div className="flex justify-center items-center gap-5 pt-1.5 font-sans">
                            <button 
                              onClick={() => controlAndroid('previous')}
                              className="text-slate-400 hover:text-white transition-all text-sm cursor-pointer flex items-center justify-center p-2 rounded-full hover:bg-white/5 active:scale-90"
                              title="Anterior (Intent/AVRCP)"
                            >
                              ⏮️
                            </button>
                            <button
                              onClick={() => controlAndroid(androidIsPlaying ? 'pause' : 'play')}
                              className="w-10 h-10 rounded-full bg-[#a4c639] hover:bg-green-400 text-slate-950 flex items-center justify-center font-bold shadow-xl shadow-green-950/45 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                              title={androidIsPlaying ? "Pausar" : "Tocar"}
                            >
                              {androidIsPlaying ? <Pause size={15} fill="#121212" /> : <Play size={15} fill="#121212" />}
                            </button>
                            <button 
                              onClick={() => controlAndroid('next')}
                              className="text-slate-400 hover:text-white transition-all text-sm cursor-pointer flex items-center justify-center p-2 rounded-full hover:bg-white/5 active:scale-90"
                              title="Próxima (Intent/AVRCP)"
                            >
                              ⏭️
                            </button>
                            <div className="flex items-center gap-2 text-slate-400 ml-3 font-mono text-[9px]">
                              <Volume2 size={12} className="text-slate-400" />
                              <span className="text-[8px] text-[#a4c639] uppercase font-bold tracking-widest font-mono bg-slate-950 border border-[#a4c639]/25 px-2 py-1 rounded">
                                SOM DIRETO DO SISTEMA
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : mediaControlMode === 'simulator' ? (
                        /* SIMULATOR COCKPIT DISPLAY CASE */
                        <div className="space-y-4 my-2.5">
                          <div className="flex gap-4 items-center flex-col sm:flex-row">
                            {/* Spinning Vinyl element */}
                            <div className="relative w-28 h-28 rounded-full bg-slate-950 border border-white/10 shadow-2xl flex items-center justify-center overflow-hidden shrink-0">
                              <div 
                                className={`absolute inset-1.5 rounded-full bg-emerald-950 flex items-center justify-center border-4 border-slate-900 ${isPlaying ? 'animate-spin' : ''}`} 
                                style={{ animationDuration: sensors.rpm > 5000 ? '0.8s' : '2.8s' }}
                              >
                                <Music size={30} className="text-emerald-500 shrink-0" />
                              </div>
                              <div className="w-4 h-4 rounded-full bg-[#121212] border-2 border-slate-900 absolute z-10" />
                            </div>

                            {/* Active metadata info */}
                            <div className="text-left space-y-1.5 flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="text-[8px] tracking-widest font-mono text-indigo-400 font-extrabold uppercase bg-indigo-950/40 border border-indigo-900/30 px-2 py-0.5 rounded-full">
                                  AAC Bluetooth Ativo
                                </span>
                                <span className="text-[8px] tracking-widest font-mono text-blue-400 font-extrabold uppercase bg-blue-950/45 border border-blue-900/30 px-2 py-0.5 rounded-full">
                                  DISPOSITIVO: {pairedDeviceName}
                                </span>
                              </div>
                              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white line-clamp-1">
                                {playlist[trackIndex].title}
                              </h3>
                              <p className="text-xs text-slate-400 font-mono truncate">
                                {playlist[trackIndex].artist}
                              </p>
                              <div className="text-[9px] text-slate-500 uppercase font-mono bg-slate-950/50 p-1.5 rounded border border-white/5 inline-block !mt-2">
                                Modulação Pitch CAN-Bus: {isPlaying ? `${(sensors.rpm / 60).toFixed(0)} Hz` : 'Mídia Pausada'}
                              </div>
                            </div>
                          </div>

                          {/* Interactive Spectrum Waves */}
                          <div className="space-y-1">
                            <div className="flex items-end justify-between gap-1.5 h-12 w-full px-2">
                              {Array.from({ length: 24 }).map((_, idx) => {
                                const randomScalar = isPlaying 
                                  ? Math.abs(Math.sin((idx + sensors.rpm) * 0.4)) 
                                  : 0.15;
                                const calculatedHeight = Math.max(15, randomScalar * 100);
                                return (
                                  <div
                                    key={idx}
                                    className="bg-gradient-to-t from-indigo-650 to-[#1db954] rounded-sm w-full transition-all duration-75"
                                    style={{ height: `${calculatedHeight}%` }}
                                  />
                                );
                              })}
                            </div>

                            {/* Track scrub bar */}
                            <div className="pt-2 flex items-center justify-between font-mono text-[9px] text-slate-500">
                              <span>{Math.floor(currentTime / 60).toString().padStart(2, '0')}:{(Math.floor(currentTime % 60)).toString().padStart(2, '0')}</span>
                              <div 
                                onClick={(e) => {
                                  if (!audioRef.current) return;
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const clickX = e.clientX - rect.left;
                                  const percent = clickX / rect.width;
                                  const targetTime = percent * duration;
                                  audioRef.current.currentTime = targetTime;
                                  setCurrentTime(targetTime);
                                }}
                                className="flex-1 mx-3 rounded-full bg-slate-800 h-1 relative overflow-hidden cursor-pointer hover:h-1.5 transition-all"
                                title="Arrastar progresso"
                              >
                                <div className="h-full bg-[#1db954] rounded-full" style={{ width: `${(currentTime / (duration || 1)) * 100}%` }} />
                              </div>
                              <span>{playlist[trackIndex].duration}</span>
                            </div>
                          </div>

                          {/* Control Hub Triggers */}
                          <div className="flex justify-center items-center gap-5 pt-1.5">
                            <button 
                              onClick={() => setTrackIndex(prev => (prev - 1 + playlist.length) % playlist.length)}
                              className="text-slate-400 hover:text-white transition-all text-sm cursor-pointer flex items-center justify-center p-2 rounded-full hover:bg-white/5 active:scale-90"
                              title="Anterior"
                            >
                              ⏮️
                            </button>
                            <button
                              onClick={() => setIsPlaying(!isPlaying)}
                              className="w-10 h-10 rounded-full bg-[#1db954] hover:bg-green-450 text-slate-950 flex items-center justify-center font-bold shadow-xl shadow-green-950/45 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                              title={isPlaying ? "Pausar" : "Tocar"}
                            >
                              {isPlaying ? <Pause size={15} fill="#121212" /> : <Play size={15} fill="#121212" />}
                            </button>
                            <button 
                              onClick={() => setTrackIndex(prev => (prev + 1) % playlist.length)}
                              className="text-slate-400 hover:text-white transition-all text-sm cursor-pointer flex items-center justify-center p-2 rounded-full hover:bg-white/5 active:scale-90"
                              title="Próxima"
                            >
                              ⏭️
                            </button>
                            <div className="flex items-center gap-2 text-slate-500 ml-3 font-mono text-[9px]" title="Ajustar Volume">
                              <Volume2 size={12} className="text-slate-400" />
                              <input 
                                type="range"
                                min="0"
                                max="1"
                                step="0.05"
                                value={musicVolume}
                                onChange={(e) => setMusicVolume(Number(e.target.value))}
                                className="w-14 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#1db954]"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* SPOTIFY WEB API REAL DEVICE DISPLAY */
                        <div className="flex-1 flex flex-col justify-between my-2 font-sans space-y-3">
                          {!spotifyToken ? (
                            /* INSTRUCTIONS OR AUTHORIZATION PROMPT */
                            <div className="space-y-3.5 my-1 text-left bg-slate-900/30 p-3.5 rounded-xl border border-white/5">
                              <div className="space-y-1.5">
                                <h4 className="text-xs font-bold text-[#1db954] uppercase tracking-wide flex items-center gap-1.5">
                                  <span>🔌 Parear seu Celular Real via Spotify Web API</span>
                                </h4>
                                <p className="text-[10px] text-slate-450 leading-relaxed">
                                  Visualize e controle qualquer música tocando no seu smartphone físico real (ou computador), exibindo as capas dos discos e sincronização real de progresso!
                                </p>
                              </div>

                              <div className="space-y-2 text-[10px]">
                                <div className="space-y-1">
                                  <label className="text-slate-400 block font-semibold">1. Insira sua Spotify Client ID (Obtenha no Spotify Developer Dashboard):</label>
                                  <div className="flex gap-2">
                                    <input 
                                      type="text"
                                      placeholder="Ex: 4ee415dbd09f4dd79e49339e..."
                                      value={spotifyClientId}
                                      onChange={(e) => setSpotifyClientId(e.target.value)}
                                      className="flex-1 bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs text-slate-200 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono"
                                    />
                                    <button
                                      onClick={() => setShowSpotifyConfig(!showSpotifyConfig)}
                                      className="px-2 bg-slate-800 border border-white/5 rounded text-slate-400 hover:text-white transition-all hover:bg-slate-700 font-mono"
                                    >
                                      {showSpotifyConfig ? "Fechar Ajuda" : "Como configurar?"}
                                    </button>
                                  </div>
                                </div>

                                {showSpotifyConfig && (
                                  <div className="p-2.5 bg-slate-950/90 border border-indigo-950 text-slate-300 rounded leading-relaxed text-[9px] font-mono space-y-1.5 animate-slide-in">
                                    <p className="text-indigo-400 font-bold">Configuração do Spotify Developer:</p>
                                    <p>1. Acesse <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">developer.spotify.com</a>;</p>
                                    <p>2. Crie um App e registre a seguinte <strong>Redirect URI</strong> nas configurações do app:</p>
                                    <p className="text-white bg-slate-900 p-1 rounded font-bold break-all select-all">{window.location.origin}/</p>
                                    <p>3. Salve, copie a Client ID fornecida e cole-a no campo acima!</p>
                                  </div>
                                )}

                                <div className="h-px bg-white/5" />

                                <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                                  <button
                                    onClick={handleConnectSpotify}
                                    className="flex-1 py-2 bg-[#1db954] hover:bg-green-450 text-slate-950 rounded font-black text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-900/10"
                                  >
                                    <Music size={11} fill="#121212" />
                                    <span>CONECTAR MINHA CONTA SPOTIFY</span>
                                  </button>
                                  
                                  {/* Direct Token Paste Form Alternative */}
                                  <div className="flex-1 flex gap-1 items-center">
                                    <input 
                                      type="password"
                                      placeholder="Ou cole o Access Token rápido..."
                                      value={spotifyTargetTokenInput}
                                      onChange={(e) => setSpotifyTargetTokenInput(e.target.value)}
                                      className="flex-1 bg-slate-900 border border-white/10 rounded px-2 py-1.5 text-[9px] outline-none font-mono"
                                    />
                                    <button
                                      onClick={() => {
                                        if (spotifyTargetTokenInput.trim()) {
                                          setSpotifyToken(spotifyTargetTokenInput.trim());
                                          localStorage.setItem('spotify_access_token', spotifyTargetTokenInput.trim());
                                          setMediaControlMode('spotify');
                                          setSpotifyTargetTokenInput('');
                                          setPulseWaveConnection(true);
                                          setTimeout(() => setPulseWaveConnection(false), 2000);
                                        }
                                      }}
                                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-[9px] font-bold border border-white/10 cursor-pointer"
                                    >
                                      Linkar
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* SPOTIFY ACTIVE PLAYBACK PANEL */
                            <div className="space-y-3.5 my-1">
                              <div className="flex gap-4 items-center flex-col sm:flex-row">
                                {spotifyAlbumArt ? (
                                  <img 
                                    src={spotifyAlbumArt} 
                                    alt="Capa Álbum Spotify" 
                                    className="w-24 h-24 rounded-xl border border-white/15 shadow-2xl object-cover shrink-0" 
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="w-24 h-24 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center shrink-0">
                                    <Music size={32} className="text-[#1db954]" />
                                  </div>
                                )}

                                <div className="text-left space-y-1.5 flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[8px] bg-emerald-950/60 text-[#1db954] px-2 py-0.5 rounded border border-emerald-900/40 font-mono uppercase font-black tracking-widest flex items-center gap-1">
                                      <span className="w-1 h-1 bg-[#1db954] rounded-full animate-ping" />
                                      Sincronizado via Celular
                                    </span>
                                  </div>
                                  <h3 className="text-base font-black tracking-tight text-white line-clamp-1">
                                    {spotifyTrackName}
                                  </h3>
                                  <p className="text-xs text-slate-400 font-mono truncate">
                                    {spotifyArtist}
                                  </p>
                                  <div className="flex gap-2 items-center">
                                    <button 
                                      onClick={handleDisconnectSpotify}
                                      className="text-[8px] uppercase tracking-wider font-mono text-rose-400 bg-rose-950/30 border border-rose-950 hover:bg-rose-900/30 px-2 py-1 rounded mt-1 transition-all"
                                    >
                                      Desparear Aparelho
                                    </button>
                                    <span className="text-[8px] font-mono text-slate-500">Sincronia ativa real-time (API)</span>
                                  </div>
                                </div>
                              </div>

                              {/* Progress bar info for Spotify */}
                              <div className="space-y-1 bg-slate-950/60 p-2.5 rounded-lg border border-white/5">
                                <div className="flex items-center justify-between font-mono text-[9px] text-slate-500 mb-1.5">
                                  <span>{Math.floor(spotifyProgress / 60).toString().padStart(2, '0')}:{(spotifyProgress % 60).toString().padStart(2, '0')}</span>
                                  <span className="text-[#1db954] tracking-widest uppercase font-black text-[8px] shrink-0">SPOTIFY LINK ATIVO</span>
                                  <span>{Math.floor(spotifyDuration / 60).toString().padStart(2, '0')}:{(spotifyDuration % 60).toString().padStart(2, '0')}</span>
                                </div>
                                <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden relative">
                                  <div className="h-full bg-[#1db954] rounded-full" style={{ width: `${Math.min(100, (spotifyProgress / (spotifyDuration || 1)) * 100)}%` }} />
                                </div>
                              </div>

                              {/* Commands for Spotify app */}
                              <div className="flex justify-center items-center gap-5">
                                <button
                                  onClick={() => controlSpotify('previous')}
                                  className="p-2 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-full text-white cursor-pointer active:scale-90 select-none text-xs"
                                >
                                  ⏮️
                                </button>
                                <button
                                  onClick={() => controlSpotify(spotifyIsPlaying ? 'pause' : 'play')}
                                  className="w-12 h-12 bg-[#1db954] hover:bg-green-450 border-0 rounded-full text-slate-950 flex items-center justify-center shadow-xl shadow-green-950/45 cursor-pointer active:scale-95"
                                  title={spotifyIsPlaying ? "Pausar" : "Tocar"}
                                >
                                  {spotifyIsPlaying ? <Pause size={16} fill="#121212" /> : <Play size={16} fill="#121212" />}
                                </button>
                                <button
                                  onClick={() => controlSpotify('next')}
                                  className="p-2 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-full text-white cursor-pointer active:scale-90 select-none text-xs"
                                >
                                  ⏭️
                                </button>
                                <div className="flex items-center gap-2 text-slate-500 ml-2 font-mono text-[9px]" title="Spotify Volume Control">
                                  <Volume2 size={12} className="text-[#1db954]" />
                                  <input 
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.1"
                                    value={musicVolume}
                                    onChange={(e) => {
                                      const newVol = Number(e.target.value);
                                      setMusicVolume(newVol);
                                      controlSpotify('volume', newVol);
                                    }}
                                    className="w-16 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#1db954]"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* CAN-PCM sync footer */}
                      <div className="border-t border-white/5 pt-2 flex justify-between items-center text-[9px] font-mono text-slate-550 shrink-0 select-none mt-2">
                        <span>Console Sincronizado por Bluetooth Integrado</span>
                        <span className="text-[#1db954]">Sincronia Mapeada para Alto-falantes de Cabine</span>
                      </div>
                    </div>

                    {/* RIGHT CONTAINER: Simulated Physical Smartphone Mirroring frame (Spans 2 cols) */}
                    <div className="lg:col-span-2 flex flex-col justify-between bg-slate-950/70 border border-white/10 rounded-3xl p-3.5 shadow-2xl relative">
                      
                      {/* Top notch design of phone screen */}
                      <div className="w-24 h-4 bg-slate-900 border-x border-b border-white/10 rounded-b-md mx-auto absolute top-0 left-1/2 -translate-x-1/2 z-10 flex items-center justify-center gap-1">
                        <div className="w-1 h-1 bg-slate-800 rounded-full shrink-0" />
                        <div className="w-8 h-1 bg-slate-800 rounded-full shrink-0" />
                        <div className="w-1 h-1 bg-blue-900 rounded-full shrink-0" />
                      </div>

                      {/* Status bar layout inside phone screen */}
                      <div className="flex justify-between items-center text-[8px] font-mono text-slate-450 pt-0.5 pb-2.5 border-b border-white/5 select-none shrink-0">
                        <div className="flex items-center gap-1 font-bold">
                          <Clock size={8} className="text-indigo-400" />
                          <span>12:21 PM</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-bold">
                          <span>{mediaControlMode === 'spotify' ? 'SPOTIFY-OS' : 'AAC DUAL'}</span>
                          <span>🔋 {pairedDeviceBattery}%</span>
                          <span className="w-2.5 h-1.5 bg-indigo-500 rounded-sm inline-block shrink-0" />
                        </div>
                      </div>

                      {/* Simulated phone operating space */}
                      {mediaControlMode === 'android' ? (
                        /* REAL PHYSICAL ANDROID INTEGRATION CONSOLE */
                        <div className="flex-1 flex flex-col justify-between my-2 text-left space-y-2.5 text-xs min-h-0">
                          
                          {/* Connection details */}
                          <div className="bg-slate-900/60 p-2.5 rounded-lg border border-[#a4c639]/15 space-y-1 shrink-0">
                            <span className="text-[8px] text-slate-500 block uppercase font-mono font-bold tracking-wider">Status do Telefone Android:</span>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-white flex items-center gap-1.5 font-sans">
                                <span className={`inline-block w-2 h-2 rounded-full bg-[#a4c639] ${androidIsPlaying ? 'animate-ping' : 'animate-pulse'}`} />
                                Sincronização de Áudio Ativa
                              </span>
                              <span className="text-[8px] font-mono text-[#a4c639] font-black uppercase tracking-wider bg-green-950 px-2 py-0.5 rounded border border-green-800/30">
                                CONTROLADOR INTEGRADO
                              </span>
                            </div>
                          </div>

                          {/* Control Method Selector Tabs */}
                          <div className="bg-slate-900/80 p-1 rounded-lg flex border border-white/5 shrink-0 gap-1">
                            <button
                              onClick={() => setAndroidMethod('poll')}
                              className={`flex-1 py-1 rounded text-[8px] font-bold uppercase transition-all cursor-pointer text-center ${androidMethod === 'poll' ? 'bg-[#a4c639] text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                              title="As ações de play/pause/avançar vão para a fila local do servidor para o tablet/celular consultar"
                            >
                              Fila local (OBD/Central)
                            </button>
                            <button
                              onClick={() => setAndroidMethod('macrodroid')}
                              className={`flex-1 py-1 rounded text-[8px] font-bold uppercase transition-all cursor-pointer text-center ${androidMethod === 'macrodroid' ? 'bg-[#a4c639] text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                              title="As ações disparam comandos de nuvem diretos ao MacroDroid no celular real"
                            >
                              MacroDroid (Qualquer Celular)
                            </button>
                          </div>

                          {/* Method description / input space */}
                          {androidMethod === 'poll' ? (
                            <div className="p-2.5 rounded-lg bg-slate-950/85 border border-white/5 space-y-1.5 overflow-y-auto max-h-[145px] shrink-0 font-sans">
                              <span className="text-[8px] text-[#a4c639] uppercase font-black tracking-widest font-mono block">Como funciona (Fila do Servidor):</span>
                              <p className="text-[9px] text-slate-350 leading-relaxed">
                                Quando você clica em <strong className="text-white">Tocar, Pausar ou Avançar</strong> nos controles centrais do painel, estes comandos são salvos na fila local do servidor de imediato.
                              </p>
                              <div className="bg-slate-900/90 p-1.5 rounded text-[8px] font-mono text-emerald-400 space-y-0.5 select-all border border-white/5">
                                <div>{`# URL de escuta de comandos no celular:`}</div>
                                <div className="text-white">{`GET /api/android/media/command`}</div>
                                <div className="text-slate-500">{`Retorna: { "commands": ["play", "next"] }`}</div>
                              </div>
                              <p className="text-[8px] text-slate-500 leading-normal">
                                Cole em uma tarefa repetitiva na sua central ou celular para ler os comandos e simular as teclas de som físicas do Android nativo!
                              </p>
                            </div>
                          ) : (
                            <div className="p-2.5 rounded-lg bg-slate-950/85 border border-white/5 space-y-1.5 overflow-y-auto max-h-[145px] shrink-0 font-sans">
                              <span className="text-[8px] text-[#a4c639] uppercase font-black tracking-widest font-mono block">Chave de Nuvem MacroDroid:</span>
                              <div className="space-y-1">
                                <label className="text-[8px] text-slate-450 uppercase font-mono block">MacroDroid Device ID:</label>
                                <input
                                  type="text"
                                  value={androidMacroDroidId}
                                  onChange={(e) => {
                                    const val = e.target.value.trim();
                                    setAndroidMacroDroidId(val);
                                    localStorage.setItem('android_macrodroid_id', val);
                                  }}
                                  placeholder="Cole seu ID do MacroDroid (ex: d85f832c-...)"
                                  className="w-full bg-slate-900 text-[10px] text-white px-2 py-1 rounded border border-white/10 outline-none focus:border-[#a4c639] font-mono"
                                  title="Seu Device ID que o aplicativo MacroDroid gera para Webhooks"
                                />
                              </div>
                              <p className="text-[8px] text-slate-400 leading-normal !mt-2">
                                No MacroDroid do celular, crie 4 gatilhos do tipo <strong>Gatilho de Webhook</strong> com os nomes de ID: <code className="text-white">media-play</code>, <code className="text-white">media-pause</code>, <code className="text-white">media-next</code> e <code className="text-white">media-previous</code>. Associe cada um à ação nativa <strong>Controlar Mídia (Tocar/Pausar/Avançar)</strong> para dominar qualquer áudio!
                              </p>
                            </div>
                          )}

                          {/* Interactive Emulated Push Actions (for testing in the code dashboard) */}
                          <div className="space-y-1 shrink-0 bg-slate-900/30 p-2 border border-white/5 font-sans rounded-lg">
                            <span className="text-[8px] text-slate-400 block uppercase font-mono font-bold">Simular Envio de Música do Celular:</span>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                onClick={async () => {
                                  try {
                                    await fetch('/api/android/media', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        title: "A Estrada",
                                        artist: "Cidade Negra",
                                        album: "Reggae Brasil",
                                        isPlaying: true,
                                        progress: 45,
                                        duration: 215
                                      })
                                    });
                                    setAndroidLogState("Recebido Broadcast: Cidade Negra - A Estrada.");
                                  } catch (_) {}
                                }}
                                className="px-2 py-1 bg-slate-900/60 hover:bg-slate-800 rounded border border-white/5 text-[9px] text-left text-slate-300 font-medium truncate cursor-pointer"
                              >
                                🎵 Reggae (Cidade Negra)
                              </button>
                              <button
                                onClick={async () => {
                                  try {
                                    await fetch('/api/android/media', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        title: "Evidências",
                                        artist: "Chitãozinho & Xororó",
                                        album: "Clássicos Sertanejos",
                                        isPlaying: true,
                                        progress: 112,
                                        duration: 295
                                      })
                                    });
                                    setAndroidLogState("Recebido Broadcast: Chitãozinho & Xororó - Evidências.");
                                  } catch (_) {}
                                }}
                                className="px-2 py-1 bg-slate-900/60 hover:bg-slate-800 rounded border border-white/5 text-[9px] text-left text-slate-300 font-medium truncate cursor-pointer"
                              >
                                🎸 Sertanejo (Evidências)
                              </button>
                            </div>
                          </div>

                          {/* Live Android Broadcast intent Log console */}
                          <div className="bg-slate-950 p-2 rounded-lg border border-white/10 font-mono text-[8px] text-slate-450 h-[48px] shrink-0 overflow-y-auto">
                            <span className="text-[#a4c639] font-black uppercase text-[7px] tracking-wider block mb-0.5">LOGS DE INTENT/BROADCAST:</span>
                            <div className="text-slate-300 leading-normal truncate">
                              &gt; {androidLogState}
                            </div>
                          </div>

                        </div>
                      ) : mediaControlMode === 'simulator' ? (
                        /* DEVICE INTERACTIVE EMULATION FORM */
                        <div className="flex-1 flex flex-col justify-between my-2 text-left space-y-2.5 text-xs min-h-0">
                          
                          {/* Pair state title customizable */}
                          <div className="space-y-0.5 shrink-0 bg-slate-900/40 p-2 rounded-lg border border-white/5">
                            <label className="text-[8px] text-slate-500 block uppercase font-mono font-bold">Identificação Aparelho:</label>
                            <div className="flex gap-1.5 items-center justify-between">
                              <input 
                                type="text"
                                value={pairedDeviceName}
                                onChange={(e) => setPairedDeviceName(e.target.value.substring(0, 18))}
                                className="bg-transparent border-0 outline-none focus:ring-0 text-white font-bold p-0 m-0 w-full focus:bg-slate-850 focus:px-1 rounded"
                                title="Clique para editar apelido do celular"
                                placeholder="..."
                              />
                              <span className="text-[10px] text-emerald-400 font-mono shrink-0 font-extrabold">🟢 PAREADO</span>
                            </div>
                          </div>

                          {/* Music catalogue on smartphone device */}
                          <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 pr-1 max-h-[160px] min-h-[120px]">
                            <span className="text-[8px] text-slate-500 block uppercase font-mono font-bold tracking-wider mb-1">Músicas no aparelho (Toque para passar):</span>
                            
                            {playlist.map((item, idx) => {
                              const active = trackIndex === idx;
                              return (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    setTrackIndex(idx);
                                    // Trigger quick transmitter visual feedback
                                    setPulseWaveConnection(true);
                                    setTimeout(() => setPulseWaveConnection(false), 800);
                                  }}
                                  className={`w-full p-2 rounded-lg text-left transition-all border outline-none text-[10px] cursor-pointer block select-none ${active ? 'bg-indigo-950/80 text-white border-indigo-500/40 shadow-inner' : 'bg-slate-900/30 text-slate-400 border-white/5 hover:bg-slate-900/75'}`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <div className="truncate shrink">
                                      <strong className={`block truncate ${active ? 'text-indigo-300' : 'text-slate-300'}`}>{item.title}</strong>
                                      <span className="text-[8px] font-mono text-slate-500">{item.artist}</span>
                                    </div>
                                    <span className="text-[8px] font-mono text-slate-500 shrink-0">{item.duration}</span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* Action reflection banner */}
                          <div className="p-2 bg-indigo-950/30 border border-indigo-900/30 text-[9px] text-[#25dbff] leading-normal rounded-xl font-mono shrink-0 text-center">
                            MUDANÇA EM TEMPO REAL: Toda ação no celular espelha instantaneamente pro painel do console carro, provando comunicação sem fio excelente.
                          </div>

                        </div>
                      ) : (
                        /* SPOTIFY REAL LINK EMULATOR ADVICE */
                        <div className="flex-1 flex flex-col justify-center items-center text-center p-3 text-slate-400 space-y-2.5 min-h-[220px]">
                          <div className="p-3 rounded-full bg-slate-900 border border-white/5 text-[#1db954] shrink-0 animate-pulse">
                            <Smartphone size={24} />
                          </div>
                          <div className="space-y-1 select-text">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Aparelho Físico Ativo</h4>
                            <p className="text-[10px] text-slate-400 leading-normal max-w-xs">
                              {spotifyToken 
                                ? `Comunicando com seu celular via conta Spotify. Passar, pausar ou alterar músicas no seu Spotify real vai atualizar automaticamente os gráficos do painel!`
                                : `Spotify Web Link aguardando pareamento de conta física. Insira sua Client ID ou Token e autorize a comunicação via Bluetooth simulado no console esquerdo.`
                              }
                            </p>
                          </div>
                          
                          {spotifyToken && (
                            <div className="p-2.5 bg-emerald-950/30 border border-emerald-900/30 text-[9px] text-emerald-400 leading-normal rounded-lg font-mono">
                              📡 Polling do Celular Ativo a cada 2.0s
                            </div>
                          )}
                        </div>
                      )}

                      {/* Home sweep indicator for phone interface */}
                      <div className="w-16 h-1 bg-slate-700/80 rounded-full mx-auto mt-2 select-none shrink-0" />
                    </div>

                  </div>
                </div>
              )}

            </div>
          </div>

          {/* RIGHT SIDEBAR: HIGH CONTRACT TELEMETRY DISPLAY ("com as informação real do carro, quando tiver comunicação") */}
          <div className="w-full md:w-56 bg-slate-950 border-t md:border-t-0 p-3.5 flex flex-col justify-between font-mono relative select-none z-10 shrink-0">
            
            <div className="space-y-4">
              <div className="border-b border-white/5 pb-2.5 flex items-center justify-between text-[11px] font-bold text-indigo-400">
                <span className="flex items-center gap-1">
                  <Gauge size={13} />
                  TELEMETRIA CAN REAL
                </span>
                <span className="text-[9px] text-slate-500 bg-slate-900 border border-white/5 px-2 py-0.5 rounded">
                  {connection === 'connected' ? 'OBD: ON' : 'OBD: OFF'}
                </span>
              </div>

              {/* Speedometer telemetry */}
              <div className="bg-slate-900/40 border border-white/5 p-2.5 rounded-xl text-center relative overflow-hidden">
                <span className="text-[9px] text-slate-500 block uppercase font-bold tracking-wider">Velocômetro Real</span>
                <div className="flex items-baseline justify-center gap-1 mt-1">
                  <span className="text-4xl font-extrabold font-mono text-white leading-none tracking-tight">
                    {sensors.speed}
                  </span>
                  <span className="text-[11px] font-bold text-rose-500">KM/H</span>
                </div>
                <div className="w-full bg-slate-950 h-1 rounded-full mt-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-emerald-500 to-rose-600 h-full transition-all duration-300" style={{ width: `${Math.min(100, (sensors.speed / 240) * 100)}%` }} />
                </div>
              </div>

              {/* RPM telemetry */}
              <div className="bg-slate-900/40 border border-white/5 p-2.5 rounded-xl text-center relative overflow-hidden">
                <span className="text-[10px] text-emerald-400 font-extrabold font-mono uppercase tracking-widest block mb-0.5">
                  RPM
                </span>
                <div className="flex items-center justify-center gap-1 mt-1">
                  <span className={`text-4xl font-extrabold font-mono leading-none tracking-tight ${sensors.rpm > 6500 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
                    {sensors.rpm}
                  </span>
                </div>
                
                {/* Visual horizontal RPM indicator bar */}
                <div className="grid grid-cols-10 gap-0.5 h-2 mt-2 rounded overflow-hidden">
                  {Array.from({ length: 10 }).map((_, idx) => {
                    const stepRpm = idx * 800;
                    const isActive = sensors.rpm >= stepRpm;
                    let color = 'bg-slate-800';
                    if (isActive) {
                      color = idx < 6 ? 'bg-emerald-500' : idx < 8 ? 'bg-amber-400' : 'bg-red-500 animate-pulse';
                    }
                    return <div key={idx} className={`h-full ${color}`} />;
                  })}
                </div>
              </div>

              {/* Water Temperature and Turbo boost gauge */}
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="bg-slate-900/40 border border-white/5 p-2 rounded text-center">
                  <span className="text-slate-500">ARREFECIMENTO</span>
                  <strong className="text-sm block font-mono text-rose-400 mt-1">{sensors.coolantTemp}°C</strong>
                  <div className="w-full bg-slate-950 h-0.5 mt-1 rounded-full overflow-hidden">
                    <div className="bg-rose-500 h-full" style={{ width: `${Math.min(100, (sensors.coolantTemp / 130) * 100)}%` }} />
                  </div>
                </div>

                <div className="bg-slate-900/40 border border-white/5 p-2 rounded text-center">
                  <span className="text-slate-500">TURBINA</span>
                  <strong className="text-sm block font-mono text-cyan-400 mt-1">{sensors.boost.toFixed(1)} BAR</strong>
                  <div className="w-full bg-slate-950 h-0.5 mt-1 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full" style={{ width: `${Math.min(100, (sensors.boost / 2.0) * 100)}%` }} />
                  </div>
                </div>
              </div>

              {/* Operational Real log tracker simulating CAN communications query packets */}
              <div className="bg-slate-950 border border-white/5 rounded-xl p-2.5 text-[9px] text-slate-500 leading-normal max-h-36 overflow-y-auto select-none font-mono">
                <div className="flex justify-between items-center text-slate-400 border-b border-white/5 pb-1 mb-1.5 font-bold uppercase text-[8px] tracking-wide">
                  <span>LOGGER DE BARRAMENTO (CAN)</span>
                  {connection === 'connected' && <span className="text-emerald-500 animate-pulse text-[8px] font-black">STREAM ON</span>}
                </div>
                <div className="space-y-1 overflow-x-hidden">
                  {obdLogs.slice(0, 4).map((log, idx) => (
                    <div key={idx} className="whitespace-nowrap overflow-hidden text-ellipsis max-w-[195px] text-slate-400 text-[8px]">
                      {log}
                    </div>
                  ))}
                  <div className="text-[8px] text-slate-500 italic">
                    ⚓ BaudRate: 500 kbps (CAN)
                  </div>
                  <div className="text-[8px] text-green-500 font-bold">
                    [REAL CAN] COM_STABLE: OK
                  </div>
                </div>
              </div>

            </div>

            {/* Quick action: diagnostics check */}
            <div className="border-t border-white/5 pt-2.5 mt-4 flex justify-between items-center text-[9px] text-slate-500 leading-none">
              <span>Sinal OBD: 📡 94%</span>
              <span>12.8V bateria</span>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
