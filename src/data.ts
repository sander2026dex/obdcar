import { ThemeDetails, DtcFault, TripRecord, OBDProtocol, CustomWidget } from './types';

export const COMPAT_VEHICLES = [
  'Nacional - Chevrolet Onix Turbo (Moderno)',
  'Nacional - Fiat Uno Mille Fire (Antigo)',
  'Nacional - VW Gol GTI 2.0 (Clássico)',
  'Exportado - BMW M3 E92 V8',
  'Exportado - Audi RS6 Avant Quattro',
  'Exportado - Porsche 911 GT3 RS',
  'Exportado - Tesla Model S Plaid',
  'Exportado - Nissan GTR R35 Nismo',
  'Caminhonete - Toyota Hilux D-4D Turbo',
  'Caminhonete - Ford Ranger Raptor CAN Bus',
  'Caminhão - Scania R450 J1939',
  'Moto - Honda CB1000R Neo Sports'
];

export const THEMES_LIST: ThemeDetails[] = [
  {
    id: 'bmw',
    name: 'BMW M Motorsport',
    creator: 'DashX Pro Original',
    primaryColor: '#3b82f6', // Electric blue
    glowColor: '#ef4444', // Redline red
    bgColor: '#020617', // Dark slate black
    style: 'Tacômetro ultra-visível central angular, marcas de rotação racing e luzes de corte na parte superior do quadrante para trocas manuais precisas.',
    icon: 'Zap',
    layoutFamily: 'sports_single'
  },
  {
    id: 'audi',
    name: 'Audi Virtual Cockpit',
    creator: 'DashX Pro Original',
    primaryColor: '#10b981', // Lime electric green
    glowColor: '#3b82f6',
    bgColor: '#090d16',
    style: 'Navegação GPS em tela cheia centralizada, velocímetro e tacômetro semi-circulares minimalistas deslocados lateralmente.',
    icon: 'Map',
    layoutFamily: 'split_map'
  },
  {
    id: 'porsche',
    name: 'Porsche Chrono 911',
    creator: 'Porsche Design inspired',
    primaryColor: '#eab308', // Racing yellow
    glowColor: '#ffffff',
    bgColor: '#000000',
    style: 'Clássico analógico central com ponteiro amarelo mecânico de RPM e visor digital de velocidade exato no miolo central.',
    icon: 'Radio',
    layoutFamily: 'sports_single'
  },
  {
    id: 'mercedes',
    name: 'Mercedes AMG Active',
    creator: 'AMG Custom Studio',
    primaryColor: '#ef4444', // Hot AMG Red
    glowColor: '#f97316', // Orange
    bgColor: '#050510',
    style: 'Visual Carbono 3D de alta performance premium, barras de temperatura AMG Race (Transmissão, Óleo, Turbo) ladeando os relógios.',
    icon: 'Sliders',
    layoutFamily: 'classic_dual'
  },
  {
    id: 'tesla',
    name: 'Tesla Sleek Tech',
    creator: 'Minimalist Inc.',
    primaryColor: '#ffffff', // High contrast white
    glowColor: '#10b981',
    bgColor: '#111827',
    style: 'Minimalista focado em veículo autônomo. Render tridimensional centralizado mostrando a pressão interna realtime TPMS dos pneus.',
    icon: 'Compass',
    layoutFamily: 'minimal_ev'
  },
  {
    id: 'gtr',
    name: 'Nissan GTR R-Mode',
    creator: 'Polyphony Tokyo',
    primaryColor: '#f43f5e', // Hot magenta red
    glowColor: '#14b8a6', // Teal
    bgColor: '#030712',
    style: 'Inspirado em consoles de video game japoneses, grids analíticos, medidor de forças G e histórico de pressão do coletor de admissão.',
    icon: 'Grid',
    layoutFamily: 'grid_dashboard'
  },
  {
    id: 'lamborghini',
    name: 'Lamborghini Aventador',
    creator: 'Squadra Corse',
    primaryColor: '#10b981', // Acid green
    glowColor: '#f59e0b', // Italian hot orange
    bgColor: '#000000',
    style: 'Corte hexagonal super agressivo, RPM em escala ascendente diagonal e aviso sonoro de Launch Control ativo.',
    icon: 'Activity',
    layoutFamily: 'sports_single'
  },
  {
    id: 'volvo',
    name: 'Volvo Swedish Safe',
    creator: 'Scandi Design',
    primaryColor: '#0ea5e9', // Ice blue
    glowColor: '#64748b',
    bgColor: '#0b1329',
    style: 'Design limpo nórdico, foco em consumo ecológico com indicador ativo de regeneração híbrida e piloto automático assistido.',
    icon: 'Gauge',
    layoutFamily: 'classic_dual'
  },
  {
    id: 'f1',
    name: 'Fórmula 1 Telemetry',
    creator: 'FIA Sport Pro',
    primaryColor: '#ec4899', // Hyper Pink for DRS
    glowColor: '#3b82f6',
    bgColor: '#000000',
    style: 'Barra horizontal de Shift Lights RGB sequenciais (Verde, Amarelo, Vermelho, Azul) superior, marchas massivas e dados de DRS/ERS.',
    icon: 'ZapOff',
    layoutFamily: 'f1_telemetry'
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon 2077',
    creator: 'Night City Tuners',
    primaryColor: '#06b6d4', // Cyber Cyan
    glowColor: '#f43f5e', // Neon Magenta
    bgColor: '#090514',
    style: 'Painel com visual hacker rebelde, linhas de glitch estéticos artificiais, fontes de terminal retro-digital e luzes quentes neon.',
    icon: 'Terminal',
    layoutFamily: 'futuristic'
  },
  {
    id: 'retro80s',
    name: 'Retro 80s Synthwave',
    creator: 'Miami Nights',
    primaryColor: '#f97316', // Cyber Orange
    glowColor: '#ec4899',
    bgColor: '#170621',
    style: 'Agulhas analógicas em degradê alaranjado brilhante, odômetro de roleta giratória animada e visor de rádio estético integrado.',
    icon: 'Music',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'jdm',
    name: 'JDM Tokyo Drift',
    creator: 'Osaka Highway',
    primaryColor: '#e11d48', // Imperial Red
    glowColor: '#eab308',
    bgColor: '#08080c',
    style: 'Design japonês clássico inspirado nos painéis modificados dos anos 90, com indicador ativo de ângulo de esterçamento do drift.',
    icon: 'Sun',
    layoutFamily: 'drifter_chrono'
  },
  {
    id: 'muscle',
    name: 'V8 Muscle Car Classic',
    creator: 'Detroit Iron',
    primaryColor: '#d97706', // Copper Amber
    glowColor: '#94a3b8',
    bgColor: '#0d0d0d',
    style: 'Mostradores redondos clássicos em aço escovado e aros cromados tridimensionais, ponteiro de torque alto de resposta lenta.',
    icon: 'Flame',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'offroad',
    name: 'Off-Road Adventurer',
    creator: '4x4 Expedition',
    primaryColor: '#84cc16', // Forest green
    glowColor: '#eab308',
    bgColor: '#0f172a',
    style: 'Equipado com clinômetro (Pitch e Roll visual de inclinação de montanha), altímetro barométrico digital e uma bússola de escala dinâmica.',
    icon: 'Compass',
    layoutFamily: 'heavy_duty'
  },
  {
    id: 'truck',
    name: 'Caminhão Pesado J1939',
    creator: 'Cummins Tech',
    primaryColor: '#c084fc', // Lilac Engine light
    glowColor: '#3b82f6',
    bgColor: '#070a13',
    style: 'Leitura de freio pneumático dianteiro e traseiro, nível do aditivo Arla32, horas de operação do motor diesel e limitadores de torque.',
    icon: 'Truck',
    layoutFamily: 'heavy_duty'
  },
  {
    id: 'moto',
    name: 'Moto Superbike Grid',
    creator: 'Kawasaki Tribute',
    primaryColor: '#22c55e', // Lime racing
    glowColor: '#ffffff',
    bgColor: '#000000',
    style: 'Layout ultra compacto perfeito para painéis de motocicletas de alta cilindrada com indicador circular de força G lateral nas curvas.',
    icon: 'Bike',
    layoutFamily: 'sports_single'
  },
  {
    id: 'drag',
    name: 'Drag Race Chronometer',
    creator: 'Quarter Mile Pro',
    primaryColor: '#f97316', // Flash Orange
    glowColor: '#22c55e',
    bgColor: '#030712',
    style: 'Sistema com árvore de natal de arrancada ativa (3 luzes amarelas, verde e vermelha), cronômetro automático de 0-100km/h e 400m.',
    icon: 'Flame',
    layoutFamily: 'f1_telemetry'
  },
  {
    id: 'turismo',
    name: 'Turismo Grand Road',
    creator: 'Cruising Club',
    primaryColor: '#a855f7', // Purple velvet
    glowColor: '#0ea5e9',
    bgColor: '#080812',
    style: 'Visão balanceada voltada a viagens longas, integrando dados meteorológicos externos, consumo médio por trecho e hodômetro ecológico.',
    icon: 'Navigation',
    layoutFamily: 'classic_dual'
  },
  {
    id: 'street',
    name: 'Street Outlaws Neon',
    creator: 'ShiftLight RGB Inc.',
    primaryColor: '#8b5cf6', // Indigo Glow
    glowColor: '#ec4899',
    bgColor: '#020205',
    style: 'Luzes de limite de RPM customizáveis com paleta RGB dinâmica, efeito neon sob demanda nos mostradores digitais centrais.',
    icon: 'Lightbulb',
    layoutFamily: 'futuristic'
  },
  {
    id: 'custom',
    name: 'Custom Dashboard (Editor)',
    creator: 'Criação do Usuário',
    primaryColor: '#ec4899', // Hot Pink
    glowColor: '#06b6d4',
    bgColor: '#000000',
    style: 'Editor livre para arrastar widgets, redimensionar medidores e configurar cores personalizadas para cada tipo de sensor analisado.',
    icon: 'PenTool',
    layoutFamily: 'grid_dashboard'
  },
  {
    id: 'ferrari',
    name: 'Ferrari Scuderia GTE',
    creator: 'Maranello Design',
    primaryColor: '#ef4444',
    glowColor: '#fbbf24',
    bgColor: '#0a0002',
    style: 'Painel vermelho de competição, focado em alta RPM esportiva, controle de tração FDE e avisos sonoros de rotação crítica.',
    icon: 'Flame',
    layoutFamily: 'sports_single'
  },
  {
    id: 'mclaren',
    name: 'McLaren F1 Carbon',
    creator: 'Woking Performance',
    primaryColor: '#f97316',
    glowColor: '#ffffff',
    bgColor: '#0d0d0d',
    style: 'Visual leve de fibra de carbono autêntica, tacômetro horizontal de corte linear e display secundário ultra-preciso de arrasto aerodinâmico.',
    icon: 'Sliders',
    layoutFamily: 'sports_single'
  },
  {
    id: 'bugatti',
    name: 'Bugatti Chiron W16',
    creator: 'Molsheim Atelier',
    primaryColor: '#2563eb',
    glowColor: '#93c5fd',
    bgColor: '#03071c',
    style: 'Painel refinado de alta classe, velocímetro mecânico gigante com escala até 450 km/h e medidor de potência de 1500 Cavalos central.',
    icon: 'Award',
    layoutFamily: 'classic_dual'
  },
  {
    id: 'lexus_lfa',
    name: 'Lexus LFA Motorised',
    creator: 'Aichi Engineering',
    primaryColor: '#38bdf8',
    glowColor: '#ffffff',
    bgColor: '#0f172a',
    style: 'O lendário aro metálico móvel centralizado, que desloca fisicamente em altas rotações para revelar logs secundários detalhados.',
    icon: 'Disc',
    layoutFamily: 'sports_single'
  },
  {
    id: 'supra_mk4',
    name: 'Toyota Supra RZ',
    creator: 'Highway JDM',
    primaryColor: '#eab308',
    glowColor: '#ef4444',
    bgColor: '#080c10',
    style: 'Cockpit angular analítico dos anos 90, focado no piloto, com medidor de pressão do turbo duplo sequencial e indicador de nitro mecânico.',
    icon: 'Sun',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'lancer_evo',
    name: 'Lancer Evolution Rally',
    creator: 'Ralliart Division',
    primaryColor: '#dc2626',
    glowColor: '#ef4444',
    bgColor: '#000000',
    style: 'Painel de rali analógico analítico extrema poeira, indicador ativo de diferencial central ativo ACD (Tarmac, Gravel, Snow) e super turbo.',
    icon: 'Activity',
    layoutFamily: 'drifter_chrono'
  },
  {
    id: 'wrx_sti',
    name: 'Subaru Impreza STI',
    creator: 'STi Teknica',
    primaryColor: '#1d4ed8',
    glowColor: '#eab308',
    bgColor: '#010515',
    style: 'Fundo clássico de ponteiros azuis e escala de rotação de corte vermelha a 8.000 giros, com visor mecânico de diferencial dinâmico DCCD.',
    icon: 'Zap',
    layoutFamily: 'classic_dual'
  },
  {
    id: 'skyline_r34',
    name: 'Skyline GT-R Midnight',
    creator: 'Nismo Heritage',
    primaryColor: '#3b82f6',
    glowColor: '#10b981',
    bgColor: '#050b14',
    style: 'Famoso painel de diagnósticos MFD com medidores de temperatura de óleo, água, pressão de turbo e balanço de torque ATTESA-ETS 4WD.',
    icon: 'Grid',
    layoutFamily: 'drifter_chrono'
  },
  {
    id: 'vintage_mustang',
    name: 'Ford Mustang 1965',
    creator: 'Classic Detroit',
    primaryColor: '#d97706',
    glowColor: '#fef08a',
    bgColor: '#0a0a0a',
    style: 'Mostradores redondos de aço cromados e texturas rústicas de madeira, velocímetro horizontal analógico clássico com luz âmbar suave.',
    icon: 'Compass',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'vintage_30s',
    name: 'Art Deco Delahaye',
    creator: 'Vintage Coachwork',
    primaryColor: '#f59e0b',
    glowColor: '#fef3c7',
    bgColor: '#17120a',
    style: 'O requinte de 1930 com fontes góticas, aros folheados a ouro escovado, ponteiro de velocidade suntuoso e fundo de veludo marrom escuro.',
    icon: 'Radio',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'electric_ev',
    name: 'Eco Green Electric Leaf',
    creator: 'Sustain Group',
    primaryColor: '#10b981',
    glowColor: '#34d399',
    bgColor: '#02120b',
    style: 'Concentrado na regeneração da frenagem acumulada, carga da célula de bateria, autonomia real estimada e consumo em watts hora por km.',
    icon: 'Zap',
    layoutFamily: 'minimal_ev'
  },
  {
    id: 'quantum_collider',
    name: 'Quantum Particle HUD',
    creator: 'CERN Labs',
    primaryColor: '#a855f7',
    glowColor: '#c084fc',
    bgColor: '#05020c',
    style: 'Agitador nuclear virtual, velocidades calculadas como porcentagem de luz e rotações simuladas como voltas de colisor.',
    icon: 'Cpu',
    layoutFamily: 'grid_dashboard'
  },
  {
    id: 'space_orbital',
    name: 'NASA Space Shuttle Orbiter',
    creator: 'NASA Houston',
    primaryColor: '#38bdf8',
    glowColor: '#ffffff',
    bgColor: '#0a101d',
    style: 'Leituras de pressurização do propulsor RCS, tanques de LOX criogênicos, velocidade orbital de inclinação e altitude relativa.',
    icon: 'Navigation',
    layoutFamily: 'heavy_duty'
  },
  {
    id: 'sub_deepsea',
    name: 'Sonar Submarine Control',
    creator: 'Subsea Navigation',
    primaryColor: '#06b6d4',
    glowColor: '#22d3ee',
    bgColor: '#030910',
    style: 'Painel com mapa acústico de radar submarino, indicador de prumo/profundidade em metros e vazão d\'água pelas turbinas elétricas.',
    icon: 'Compass',
    layoutFamily: 'split_map'
  },
  {
    id: 'koenigsegg',
    name: 'Koenigsegg Ghost Jesko',
    creator: 'K-Segg Sweden',
    primaryColor: '#eab308',
    glowColor: '#ffffff',
    bgColor: '#000005',
    style: 'Painel montado no próprio cubo do volante que gira em sintonia mecânica com a direção para manter visualização impecável dos sensores.',
    icon: 'ZapOff',
    layoutFamily: 'f1_telemetry'
  },
  {
    id: 'pagani_huayra',
    name: 'Pagani Huayra Jewel',
    creator: 'Modena Art',
    primaryColor: '#cbd5e1',
    glowColor: '#f1f5f9',
    bgColor: '#0a0b0d',
    style: 'Visual extravagante imitando relógios de luxo suíços com agulhas finas mecânicas, engrenagens visíveis de cobre e luz branca brilhante.',
    icon: 'Award',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'honda_civic',
    name: 'Civic Type-R VTEC',
    creator: 'Saitama Works',
    primaryColor: '#f43f5e',
    glowColor: '#f43f5e',
    bgColor: '#000000',
    style: 'Modo de corrida +R super afiado com barra luminosa VTEC acendendo no topo, medidor de cronometragem de volta por GPS ativo.',
    icon: 'Flame',
    layoutFamily: 'sports_single'
  },
  {
    id: 'dakar_rally',
    name: 'Dakar Desert Offroad',
    creator: 'Dakar Stage',
    primaryColor: '#f97316',
    glowColor: '#f59e0b',
    bgColor: '#170b03',
    style: 'Foco exclusivo em mapas de Waypoints, bússola terrestre magnética, pressão individual das suspensões do jipe e inclinômetro hidráulico.',
    icon: 'Map',
    layoutFamily: 'split_map'
  },
  {
    id: 'wangan_midnight',
    name: 'Tokyo Bay Express Wangan',
    creator: 'Wangan Club',
    primaryColor: '#4f46e5',
    glowColor: '#6366f1',
    bgColor: '#04020a',
    style: 'Painel escuro fúturo com iluminação azul misteriosa de velocidade para corridas de rodovia noturnas, alertas de radar de tráfego.',
    icon: 'Activity',
    layoutFamily: 'drifter_chrono'
  },
  {
    id: 'aston_chrono',
    name: 'Aston Martin Chronos',
    creator: 'Gaydon Premium',
    primaryColor: '#059669',
    glowColor: '#a7f3d0',
    bgColor: '#020d09',
    style: 'Elegância britânica clássica, ponteiros analógicos finos com direções invertidas e mostrador fino de potência remanescente de torque.',
    icon: 'Sliders',
    layoutFamily: 'classic_dual'
  },
  {
    id: 'bentley_mulliner',
    name: 'Bentley Mulliner Elite',
    creator: 'Crewe Atelier',
    primaryColor: '#0284c7',
    glowColor: '#ffffff',
    bgColor: '#020612',
    style: 'Painel com aros diamantados iluminados, acabamento impecável simulando safira real e display de trip computer formal executivo.',
    icon: 'Sliders',
    layoutFamily: 'classic_dual'
  },
  {
    id: 'corvette_c8',
    name: 'Chevrolet Corvette C8 Track',
    creator: 'Detroit Corvette',
    primaryColor: '#ffffff',
    glowColor: '#ef4444',
    bgColor: '#0e0e11',
    style: 'O cockpit futurista da C8 com barra de tacômetro de formato curvado horizontal central, sensor de força da gravidade em quatro canais.',
    icon: 'Activity',
    layoutFamily: 'sports_single'
  },
  {
    id: 'fighter_hud',
    name: 'F-35 Fighter Cockpit HUD',
    creator: 'Lockheed Aviation',
    primaryColor: '#22c55e',
    glowColor: '#4ade80',
    bgColor: '#001a0a',
    style: 'Visual transparente holográfico de visão militar com linhas horizontais de inclinação de pitch/roll de voo e retícula de mira fixa.',
    icon: 'Terminal',
    layoutFamily: 'futuristic'
  },
  {
    id: 'cyber_tank',
    name: 'Cybernetic Armoured Blade',
    creator: 'Robotics Mech',
    primaryColor: '#ea580c',
    glowColor: '#f97316',
    bgColor: '#0d0401',
    style: 'Layout robusto de controle militar de blindagem pesada com barras térmicas do motor nuclear e visualizador de ameaças ao redor.',
    icon: 'Truck',
    layoutFamily: 'heavy_duty'
  },
  {
    id: 'hotrod_rusty',
    name: 'Hardcore Rat Rod Rusty',
    creator: 'Savage Garage',
    primaryColor: '#ca8a04',
    glowColor: '#ca8a04',
    bgColor: '#0f0c05',
    style: 'Visual rústico enferrujado, agulhas tremendo mecanicamente sob carga, barulhos acústicos do acelerador e medidor enferrujado.',
    icon: 'Flame',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'steampunk_brass',
    name: 'Steampunk Brass Chronometer',
    creator: 'Century Steam',
    primaryColor: '#ca8a04',
    glowColor: '#eab308',
    bgColor: '#171103',
    style: 'Aros dourados de latão antigo e válvulas fumegantes dinâmicas, velocímetro mecânico giratório por engrenagem visível central.',
    icon: 'Radio',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'dodge_demon',
    name: 'Dodge SRT Challenger Demon',
    creator: 'Mopar Drags',
    primaryColor: '#b91c1c',
    glowColor: '#f87171',
    bgColor: '#000000',
    style: 'O painel com logotipo do demônio agressivo vermelho de arrancada, com controle de temperatura do supercharger ativo no miolo.',
    icon: 'Flame',
    layoutFamily: 'drifter_chrono'
  },
  {
    id: 'scania_v8',
    name: 'Scania V8 King of Road',
    creator: 'Svenska Scania',
    primaryColor: '#818cf8',
    glowColor: '#6366f1',
    bgColor: '#050710',
    style: 'Famoso painel de alta cilindrada de estrada com mostrador dinâmico da marcha do conversor automático e freio motor pneumático.',
    icon: 'Truck',
    layoutFamily: 'heavy_duty'
  },
  {
    id: 'marine_diesel',
    name: 'Ocean Cargo Cruise Marine',
    creator: 'Wärtsilä Maritime',
    primaryColor: '#0284c7',
    glowColor: '#38bdf8',
    bgColor: '#01050e',
    style: 'Console marítimo de navio petroleiro de grande calado, focado em rotações por minuto lentas (atrás de redutor) e status do hélice.',
    icon: 'Compass',
    layoutFamily: 'heavy_duty'
  },
  {
    id: 'shifter_kart',
    name: 'Compact Rotax Shifter Kart',
    creator: 'Maranello Karts',
    primaryColor: '#10b981',
    glowColor: '#34d399',
    bgColor: '#000000',
    style: 'Lona escura robusta anti-vibração com indicadores digitais simples de bateria, RPM ascendente de leds verdes e temperatura d\'água.',
    icon: 'ZapOff',
    layoutFamily: 'f1_telemetry'
  },
  {
    id: 'arcade_cabinet',
    name: 'Sega OutRun Retro Cab',
    creator: 'Tokyo Arcade',
    primaryColor: '#ec4899',
    glowColor: '#f43f5e',
    bgColor: '#160210',
    style: 'Mostrador colorido de fliperama clássico de corrida de moedas dos anos 80, com scanlines estéticas, pontuação de recorde e música ativa.',
    icon: 'Music',
    layoutFamily: 'futuristic'
  },
  {
    id: 'minimal_zen',
    name: 'Banso Minimalist Zen Ink',
    creator: 'Kyoto Design',
    primaryColor: '#475569',
    glowColor: '#94a3b8',
    bgColor: '#f8fafc', // Pristine Light Theme Dashboard!
    style: 'Layout limpo de aquarela japonesa, fundo pérola branca, linhas pretas finas de bambu servindo de medidores silenciosos e sutis.',
    icon: 'Gauge',
    layoutFamily: 'minimal_ev'
  },
  {
    id: 'lowrider_hydraulic',
    name: 'Chicano Hydraulics Bounce',
    creator: 'East LA Custom',
    primaryColor: '#d946ef',
    glowColor: '#f5d0fe',
    bgColor: '#0b010c',
    style: 'Painel com mostradores mecânicos que pulam fisicamente quando o carro acelera ou quando liga os relés pneumáticos das baterias.',
    icon: 'Sliders',
    layoutFamily: 'vintage_classic'
  },
  {
    id: 'drift_joker',
    name: 'Hoonigan Roush Drift King',
    creator: 'Ken Block Tribute',
    primaryColor: '#84cc16',
    glowColor: '#bef264',
    bgColor: '#020301',
    style: 'Gauges com marcas ácidas de fumaça de pneu verde, alerta luminoso de puxada de freia de mão mecânico de drift ativo.',
    icon: 'Activity',
    layoutFamily: 'drifter_chrono'
  },
  {
    id: 'alpine_a110',
    name: 'Alpine Rallye A110 Sport',
    creator: 'Dieppe Racing',
    primaryColor: '#2563eb',
    glowColor: '#60a5fa',
    bgColor: '#020614',
    style: 'Painel esportivo francês, em tons azuis vibrantes, com tacômetro moderno integrado e leituras rápidas de temperatura de óleo do motor.',
    icon: 'Sliders',
    layoutFamily: 'sports_single'
  },
  {
    id: 'monaco_gp',
    name: '1950 Grand Prix de Monaco',
    creator: 'Rosso Corsa',
    primaryColor: '#991b1b',
    glowColor: '#ef4444',
    bgColor: '#0e0b0b',
    style: 'Mostrador mecânico vintage com aveludado vermelho, numeração em ferro branco envelhecido e o clássico logo da Scuderia original.',
    icon: 'Award',
    layoutFamily: 'vintage_classic'
  }
];

export const PROTOCOLS_LIST: { id: OBDProtocol; name: string; speed: string; desc: string }[] = [
  { id: 'OBD2_BLUETOOTH', name: 'OBD2 Bluetooth Multiplex', speed: '38.4 kbps', desc: 'Conexão sem fio padrão para tablets android adaptadores de baixo custo (ELM327).' },
  { id: 'OBD2_USB', name: 'OBD2 USB OTG HighSpeed', speed: '115.2 kbps', desc: 'Link cabeado ultra-estável, anti-interferência ideal para centrais automotivas.' },
  { id: 'ELM327', name: 'ELM327 Standard Firmware', speed: '9.6 kbps', desc: 'Protocolo de legacia compatível com emuladores convencionais de sensores.' },
  { id: 'CAN_BUS', name: 'CAN Bus HighSpeed (11bit/500k)', speed: '500 kbps', desc: 'Rede automotiva padrão de alta fidelidade para injeção eletrônica.' },
  { id: 'CAN_FD', name: 'CAN FD Ultra (VAG/BMW/GM)', speed: '2.0 Mbps', desc: 'Dados expandidos de última geração com maior tamanho de carga de rede.' },
  { id: 'J1939', name: 'SAE J1939 Heavy Truck CAN', speed: '250 kbps', desc: 'Ideal para leitura de dados de caminhões, tratores e motores pesados de frotas.' },
  { id: 'ISO9141', name: 'ISO 9141-2 K-Line Classic', speed: '10.4 kbps', desc: 'Protocolo tradicional para veículos asiáticos e europeus pré-2005.' },
  { id: 'KWP2000', name: 'ISO 14230 KWP2000 Fast Init', speed: '10.4 kbps', desc: 'Key Word Protocol muito comum no mercado nacional entre 1999 a 2012.' },
  { id: 'J1850_PWM', name: 'SAE J1850 PWM (Ford standard)', speed: '41.6 kbps', desc: 'Protocolo de pulso elétrico para carros da montadora Ford antigos.' },
  { id: 'J1850_VPW', name: 'SAE J1850 VPW (GM standard)', speed: '10.4 kbps', desc: 'Protocolo de pulso variável para carros da montadora Chevrolet e Chrysler.' },
  { id: 'UDS', name: 'Unified Diagnostic Services (ISO 14229)', speed: '500 kbps', desc: 'Avançado sistema de diagnóstico de montadora unificado para reconfigurar ECUs.' }
];

export const FAULTS_DB: DtcFault[] = [
  {
    code: 'P0300',
    title: 'Falha Aleatória/Múltipla de Ignição Detectada',
    system: 'Motor',
    description: 'A unidade de comando (ECU) detectou que um ou mais cilindros não estão completando a faísca ou centelha de ignição no tempo mecânico otimizado.',
    severity: 'Crítica',
    causes: [
      'Velas de ignição desgastadas ou carbonizadas devido a combustível de baixa qualidade.',
      'Bobinas de ignição queimadas ou com vazamento de corrente elétrica.',
      'Bicos injetores entupidos ou com vazão irregular.',
      'Filtro de combustível obstruído limitando a vazão.'
    ],
    solutions: [
      'Remova as velas de ignição e examine se há acúmulo de carbono.',
      'Faça o teste de resistência elétrica de bobinas usando um multiteste.',
      'Cheque a pressão da bomba na linha de combustível usando um manômetro.',
      'Adicione aditivo de alta qualidade na gasolina para limpeza.'
    ]
  },
  {
    code: 'P0171',
    title: 'Mistura Ar/Combustível Demasiado Pobre (Banco 1)',
    system: 'Motor',
    description: 'Há excesso de oxigênio ou falta crítica de combustível combustível que entra na câmara de combustão, prejudicando o torque de operação.',
    severity: 'Média',
    causes: [
      'Entrada falsa de ar após o sensor de fluxo de ar MAF devido a mangueira rasgada.',
      'Sujeira ou deposição de poeira no sensor MAF.',
      'Falta de pressão de combustível devido a falha intermitente na bomba.',
      'Válvula de ventilação do cárter trincada.'
    ],
    solutions: [
      'Verifique visualmente todas as mangueiras plásticas e mangotes ao longo da admissão.',
      'Limpe o medidor de massa de ar (sensor MAF) com spray limpa-contatos isento de solventes.',
      'Avalie a regulagem de pressão do motor de injeção.'
    ]
  },
  {
    code: 'P0420',
    title: 'Eficiência do Sistema de Catalisador Abaixo do Limite',
    system: 'Motor',
    description: 'O conversor catalítico não está convertendo o monóxido de carbono e os hidrocarbonetos nos parâmetros ambientais regulatórios.',
    severity: 'Baixa',
    causes: [
      'Catalisador interno quebrado ou fundido (cerâmica interna colapsada).',
      'Leitura errática da sonda Lambda pós-catalisador (Sensor 2).',
      'Gases de escape vazando pelas juntas antes de atingir as sondas.'
    ],
    solutions: [
      'Analise se há barulhos metálicos nas panelas de silenciador do escapamento.',
      'Compare a variação de voltagem gráfica em tempo real das duas sondas Lambda.',
      'Realize uma vedação nas juntas do escape.'
    ]
  },
  {
    code: 'U0100',
    title: 'Perda de Comunicação com a ECU (Módulo de Controle)',
    system: 'ECU',
    description: 'O barramento de rede CAN perdeu a sincronia lógica com o processador principal do motor (Engine Control Unit).',
    severity: 'Crítica',
    causes: [
      'Chicote elétrico principal rompido ou aterramento solto.',
      'Tensão de bateria muito baixa durante ligamento (Start Drop de Tensão).',
      'Infiltração de água nos pinos conectores da centralina.'
    ],
    solutions: [
      'Verifique a carga da bateria com voltímetro (deve marcar acima de 12.4V desligado).',
      'Inspecione caixas de fusíveis principais procurando lâminas queimadas.',
      'Realize limpeza química com limpa-contato nos plugs da ECU.'
    ]
  },
  {
    code: 'P0234',
    title: 'Condição de Sobrepressão do Turbocharger / Compressor',
    system: 'Motor',
    description: 'A turbina está injetando mais pressão de ar coletor do que o limite seguro definido pela construtora, risco de quebra de componentes.',
    severity: 'Crítica',
    causes: [
      'Solenoide N75 (controle da válvula Wastegate) travada fechada.',
      'Válvula de alívio Wastegate travada mecanicamente.',
      'Mangueira de vácuo do atuador da geometria variável desconectada.'
    ],
    solutions: [
      'Teste o atuador da turbina aplicando pressão externa manual com bomba de vácuo.',
      'Inspecione a integridade e desobstrução das pequenas mangueiras de silicone.',
      'Verifique se os fios da válvula elétrica de controle não estão partidos.'
    ]
  },
  {
    code: 'C0035',
    title: 'Falha no Circuito do Sensor de Velocidade FL (Roda Dianteira Esquerda)',
    system: 'ABS',
    description: 'A central do antibloqueio dos freios ABS não está lendo a frequência de rotação da roda correspondente.',
    severity: 'Média',
    causes: [
      'Sensor magnético indutivo quebrado ou sujo com poeira abrasiva de pastilha PAST.',
      'Fiação do chicote quebrado no arco de movimento da roda.',
      'Roda fônica do cubo de roda com dentes quebrados ou desalinhados.'
    ],
    solutions: [
      'Desmonte a roda e use um pano seco para limpar a ponta metálica do sensor de roda.',
      'Verifique a continuidade elétrica dos fios que sobem para o módulo usando um multímetro.',
      'Substitua o sensor indutivo se a leitura Ohmica indicar resistência infinita.'
    ]
  }
];

export const TRIPS_HISTORY: TripRecord[] = [
  {
    id: 't-001',
    date: '2026-05-24',
    totalKm: 145.2,
    durationMinutes: 98,
    avgSpeed: 89,
    fuelAverage: 12.4,
    maxRpm: 6300,
    gForcePeak: 1.24
  },
  {
    id: 't-002',
    date: '2026-05-26',
    totalKm: 28.5,
    durationMinutes: 44,
    avgSpeed: 38,
    fuelAverage: 8.9,
    maxRpm: 4500,
    gForcePeak: 0.88
  },
  {
    id: 't-003',
    date: '2026-05-28',
    totalKm: 420.0,
    durationMinutes: 310,
    avgSpeed: 81,
    fuelAverage: 15.1,
    maxRpm: 5200,
    gForcePeak: 1.05
  },
  {
    id: 't-004',
    date: '2026-05-29',
    totalKm: 4.2,
    durationMinutes: 12,
    avgSpeed: 21,
    fuelAverage: 6.2,
    maxRpm: 7100,
    gForcePeak: 1.89
  }
];

export const DEFAULT_WIDGETS: CustomWidget[] = [
  {
    id: 'w-1',
    name: 'RPM do Motor',
    sensorId: 'rpm',
    x: 10,
    y: 10,
    w: 40,
    h: 40,
    color: '#ef4444',
    type: 'radial'
  },
  {
    id: 'w-2',
    name: 'Velocidade',
    sensorId: 'speed',
    x: 55,
    y: 10,
    w: 35,
    h: 40,
    color: '#3b82f6',
    type: 'radial'
  },
  {
    id: 'w-3',
    name: 'Pressão do Turbo',
    sensorId: 'boost',
    x: 10,
    y: 55,
    w: 25,
    h: 35,
    color: '#06b6d4',
    type: 'radial'
  },
  {
    id: 'w-4',
    name: 'Temperatura Motor',
    sensorId: 'coolantTemp',
    x: 40,
    y: 55,
    w: 25,
    h: 35,
    color: '#f59e0b',
    type: 'bar'
  },
  {
    id: 'w-5',
    name: 'Razão de Ar/Comb. (AFR)',
    sensorId: 'afr',
    x: 70,
    y: 55,
    w: 20,
    h: 35,
    color: '#22c55e',
    type: 'digital'
  }
];
