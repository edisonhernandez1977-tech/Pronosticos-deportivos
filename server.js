const express = require("express");
const cors = require("cors");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Modelo configurado según indicación del operador (Ing. Mateo Hernández)
const MODELO_GEMINI = process.env.GEMINI_MODEL || "gemini-3.5-flash";

const DEPORTES_30 = [
  "Fútbol (Liga BetPlay / Internacional)",
  "NBA",
  "NHL",
  "MLB",
  "Tenis de mesa",
  "Tenis ATP / WTA",
  "NFL",
  "Béisbol invernal / ligas internacionales",
  "Baloncesto FIBA / Euroliga / ligas",
  "Voleibol",
  "Rugby",
  "UFC / MMA",
  "Boxeo",
  "Fórmula 1",
  "MotoGP",
  "Ciclismo",
  "Golf",
  "Balonmano",
  "Waterpolo",
  "Hockey sobre césped",
  "Fútbol sala",
  "Bádminton",
  "Snooker / Billar",
  "Dardos",
  "Esports (LoL / CS2 / Dota 2)",
  "Cricket",
  "Tenis de playa / Padel",
  "Atletismo",
  "Natación",
  "Artes marciales / Judo / Taekwondo"
];

function horaColombia() {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    dateStyle: "full",
    timeStyle: "medium"
  }).format(new Date());
}

app.get("/api/estado", (req, res) => {
  res.json({
    ok: true,
    operador: "Ing. Mateo Hernández",
    modelo: MODELO_GEMINI,
    zonaHoraria: "America/Bogota",
    horaActualColombia: horaColombia(),
    totalDeportes: DEPORTES_30.length,
    deportes: DEPORTES_30
  });
});

app.post("/api/pronostico", async (req, res) => {
  try {
    const { deporte, partido, rama, contextoExtra } = req.body;

    if (!deporte || !partido) {
      return res.status(400).json({
        error: "Debes indicar el deporte y el partido o evento."
      });
    }

    const esNBA = deporte.toUpperCase().includes("NBA");
    const horaActual = horaColombia();

    const prompt = `
Eres un analista cuantitativo y profesional de pronósticos deportivos para el portal operado por el Ing. Mateo Hernández.
Responde SIEMPRE en español claro, directo y estructurado.

DATOS DE ENTRADA:
- Hora actual oficial en Colombia (America/Bogota): ${horaActual}
- Deporte seleccionado: ${deporte}
- Partido / Evento: ${partido}
- Rama / Categoría: ${rama || "General / Principal"}
- Contexto adicional del usuario: ${contextoExtra || "Ninguno"}

REGLAS OBLIGATORIAS DE CÁLCULO Y FORMATO:
1. Ajusta siempre fechas y horarios a hora local de Colombia (America/Bogota).
2. La probabilidad estimada debe ser un número entero entre 1% y 99% (nunca 0% ni 100%).
3. Si la probabilidad estimada es del 70% o superior, entrega RECOMENDACIÓN DIRECTA clara y fundamentada.
4. Si la probabilidad estimada es inferior al 70%, NO des recomendación directa como cerrada: presenta ANÁLISIS DE VALOR / ESCENARIO PRUDENTE o UNDER BIEN CONFIRMADO con colchón, explicando por qué no supera el 70%.
5. ${esNBA
      ? "OBLIGATORIO PARA NBA: Incluye una alerta visible recordando consultar alineaciones, lesiones y reportes oficiales hasta 1 hora antes del inicio del partido."
      : "Como el deporte NO es NBA, NO incluyas la alerta de consultar 1 hora antes por alineaciones NBA."}
6. Aplica criterios específicos por disciplina cuando corresponda:
   - En Tenis de mesa: analiza historial reciente de 10 partidos / 10 días y aplica el DOBLE FILTRO DE DESGASTE INTRADÍA (cuántos partidos ha jugado cada jugador el mismo día y el acumulado de sets/esfuerzo en la jornada).
   - En NHL y MLB: revisa con lupa abridores / porteros confirmados o probables, descanso y partidos consecutivos (back-to-back) o viajes pesados.
   - En fútbol y deportes con remates, córners, tarjetas o marcadores: evalúa líneas Under/Over con colchón, remates/córners/tarjetas y tramos del encuentro.

Estructura tu respuesta exactamente con estas secciones:
- **Hora de referencia (Colombia):**
- **Probabilidad estimada (1% a 99%):**
- **Veredicto (Recomendación Directa 70%+ o Análisis / Under con Colchón <70%):**
- **Lectura técnica y criterios aplicados:**
${esNBA ? "- **Alerta NBA (1 hora antes):**" : ""}
`;

    const respuesta = await ai.models.generateContent({
      model: MODELO_GEMINI,
      contents: prompt
    });

    res.json({
      ok: true,
      modelo: MODELO_GEMINI,
      horaColombia: horaActual,
      deporte,
      partido,
      rama: rama || "General / Principal",
      analisis: respuesta.text
    });
  } catch (error) {
    console.error("Error generando pronóstico:", error);
    res.status(500).json({
      error: "No se pudo generar el pronóstico en este momento.",
      detalle: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT} (${MODELO_GEMINI}) - Hora Colombia: ${horaColombia()}`);
});
