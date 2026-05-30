import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of GoogleGenAI
let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Return a temporary client or let it fail gracefully in endpoint
      console.warn("WARNING: GEMINI_API_KEY is not defined in the environment variables.");
    }
    ai = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY_FOR_SAFETY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return ai;
}

// REST API endpoints
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Native Android Media State Sync Memory
let currentAndroidMedia = {
  title: "Android Desconectado",
  artist: "Nenhuma música ativa via Broadcast",
  album: "Android OS Broadcast",
  isPlaying: false,
  progress: 0,
  duration: 240,
  timestamp: Date.now()
};

// Queue to hold physical media commands targeting the phone (play, pause, next, etc)
let pendingAndroidCommands: string[] = [];

// Endpoint to ingest native Android track changes (from Tasker, MacroDroid, standard plugins, or WebView controller)
app.post("/api/android/media", (req, res) => {
  const { title, artist, album, isPlaying, progress, duration } = req.body;
  if (title !== undefined) currentAndroidMedia.title = title;
  if (artist !== undefined) currentAndroidMedia.artist = artist;
  if (album !== undefined) currentAndroidMedia.album = album;
  if (isPlaying !== undefined) currentAndroidMedia.isPlaying = !!isPlaying;
  if (progress !== undefined) currentAndroidMedia.progress = Number(progress);
  if (duration !== undefined) currentAndroidMedia.duration = Number(duration);
  currentAndroidMedia.timestamp = Date.now();
  res.json({ success: true, current: currentAndroidMedia });
});

app.get("/api/android/media", (req, res) => {
  res.json(currentAndroidMedia);
});

// Endpoint to post a control command from the Web UI to the physical phone
app.post("/api/android/media/command", (req, res) => {
  const { command } = req.body;
  if (command) {
    pendingAndroidCommands.push(command);
    // Limit queue size to avoid memory growth
    if (pendingAndroidCommands.length > 20) {
      pendingAndroidCommands.shift();
    }
  }
  res.json({ success: true, pendingCount: pendingAndroidCommands.length });
});

// Endpoint for MacroDroid, Tasker or companion native app to poll and execute media key events
app.get("/api/android/media/command", (req, res) => {
  const commands = [...pendingAndroidCommands];
  pendingAndroidCommands = []; // clear queue after drain
  res.json({ commands });
});

// Diagnostic Scanner AI assistant
app.post("/api/diagnose", async (req, res) => {
  const { dtcCode, symptom, carInfo } = req.body;
  
  if (!dtcCode && !symptom) {
    return res.status(400).json({ error: "Please provide a DTC code, system fault, or symptom." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Graceful fallback with diagnostic database if API key is not configured
    return res.json({
      isSimulated: true,
      text: `### ⚠️ Modo de Demonstração (Sem Chave do Gemini configurada)

O código detectado **${dtcCode || "Falha do Sensor"}** foi processado pelo banco offline da DashX Pro:

- **Componente afetado:** Sistema Auxiliar de Emissão / Leitura da Injeção Eletrônica.
- **Gravidade:** Média. Você pode prosseguir com cautela, mas recomenda-se uma inspeção física.
- **Causa provável:** Mau contato no chicote, sujeira acumulada no sensor ou desgaste natural.
- **Solução sugerida:** Limpeza de contatos elétricos, verificação de mangueiras de vácuo, ou substituição do sensor.

*Configure sua chave GEMINI_API_KEY na aba de Secrets do AI Studio para obter laudos técnicos completos por Inteligência Artificial em tempo real baseados em diagramas reais de fábrica!*`
    });
  }

  try {
    const client = getGeminiClient();
    const prompt = `Você é o DashX Pro AI Coach, o especialista supremo em engenharia automotiva, mecânica e redes OBD2, diagnosticador profissional nível Mercedes AMG, Porsche Motorsport e Audi RS.
O usuário está rodando um laudo em um veículo:
- Carro: ${carInfo || "Carro Genérico / Antigo / Moderno"}
- Código DTC OBD2: ${dtcCode || "Nenhum código explícito (apenas sintoma)"}
- Sintomas informados: ${symptom || "Nenhum relatado"}

Por favor, gere um laudo profissional e detalhado estruturado em Markdown contendo:
1. **Nome do Código DTC & Descrição Técnica detalhada** (Exemplo: P0300 - Sensor de Falha de Ignição);
2. **Gravidade do Diagnóstico** (Crítica, Média, Baixa) com cor visual ou classificação técnica e se é seguro rodar com o veículo;
3. **Possíveis Causas Mecânicas ou Elétricas** (lista de no mínimo 3 itens estruturados com explicações simples);
4. **Soluções Recomendadas e Passo-a-passo de Manutenção** (o que o usuário ou técnico deve testar primeiro com multímetro ou visualmente);
5. **Estimativa de Custo de Reparo e Peças** (Mão de obra e peças médias no mercado).
6. **Consumos & Desempenho:** Como esta falha impacta o consumo e torque/potência estimada.

Escreva tudo em Português do Brasil (PT-BR), com tom ultra-profissional, preciso, encorajador e direto ao ponto. Use negritos e listas limpas.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const text = response.text || "Não foi possível gerar um laudo no momento.";
    res.json({ isSimulated: false, text });
  } catch (error: any) {
    console.error("Gemini API Error in /api/diagnose:", error);
    res.status(500).json({ error: "Erro de processamento da IA: " + error.message });
  }
});

// Real-time Virtual Mechanic chatbot
app.post("/api/chat", async (req, res) => {
  const { message, history, carInfo } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Mensagem vazia." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({
      isSimulated: true,
      text: `Olá! Eu sou o assistente virtual da DashX Pro 🚗💨. Notei que você está no ambiente de desenvolvimento sem uma chave GEMINI_API_KEY configurada.
      
Ainda assim, posso te dar algumas dicas gerais sobre o carro simulator! Você está rodando temas modernos como **BMW M**, **Audi Virtual Cockpit**, ou prefere o analógico de **Muscle Car**? Qualquer dúvida sobre os parâmetros (RPM, G-Force, Turbo, AFR), me chame!`
    });
  }

  try {
    const client = getGeminiClient();
    
    // System instruction setting up the virtual mechanic persona
    const systemInstruction = `Você é o DashX Pro AI AutoMechanic, um assistente de inteligência artificial embarcado no painel inteligente automotivo DashX Pro. 
Seu papel é responder perguntas sobre telemetria (RPM, temperatura, pressão, mistura ar-combustível AFR, sensor MAF/MAP, torque e cavalaria), dar dicas de preparação de motores (antigos/modernos, turbo, aspirado, fueltech, remapeamento), sanar dúvidas sobre cabos ELM327, OBD2 bluetooth/USB, instalação física de telas no console do carro, ou suporte ao próprio aplicativo DashX Pro de painel digital.
Seja muito direto, técnico, profissional e use termos automotivos reais. Responda em Português do Brasil (PT-BR).`;

    // Constructing simple history string to feed Flash
    let contextPrompt = `Histórico recente da conversa:\n`;
    if (history && Array.isArray(history)) {
      history.forEach((h: any) => {
        contextPrompt += `${h.role === 'user' ? 'Usuário: ' : 'Mecânico AI: '}${h.content}\n`;
      });
    }
    contextPrompt += `Informações sobre o carro configurado atualmente: ${carInfo || "Carro genérico completo"}\n`;
    contextPrompt += `Usuário pergunta: ${message}`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contextPrompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ isSimulated: false, text: response.text || "Não foi possível processar a resposta." });
  } catch (error: any) {
    console.error("Gemini API Error in /api/chat:", error);
    res.status(500).json({ error: "Erro ao falar com a IA: " + error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
