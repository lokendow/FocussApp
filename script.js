// --- 🚨 INICIO DE LA SECCIÓN CRÍTICA DE SEGURIDAD 🚨 ---
// ESTA CLAVE ESTÁ EXPUESTA EN CODEPEN. ÚSALA SOLO PARA PRUEBAS.
const GEMINI_API_KEY = "AIzaSyCeyUjr9ZtXdBW6b_YgCEydZc-c94VBSgk"; 
const API_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
// --- 🚨 FIN DE LA SECCIÓN CRÍTICA DE SEGURIDAD 🚨 ---


// --- DATOS INICIALES Y CONSTANTES ---
const TIEMPOS = {
    pomodoro: 25 * 60, descansoCorto: 5 * 60, descansoLargo: 15 * 60
};
const MAX_TEMAS = 3;
const MAX_PENALIZACIONES = 3; 

// --- VARIABLES DE ESTADO ---
let bancoContenido = []; 
let penalizacionesAplicadas = 0; 
let modoActual = 'pomodoro';
let totalSegundos = TIEMPOS[modoActual]; 
let intervalo; 
let estaCorriendo = false; 

// Variables de estado del Quiz
let activeQuizTopic = {}; 
let currentQuizQuestionIndex = 0;
let quizScore = 0;

// --- CAPTURA DE ELEMENTOS (DOM) ---
const display = document.getElementById('display');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const distractionBtn = document.getElementById('distraction-btn');

// Modos
const pomodoroBtn = document.getElementById('pomodoro-mode-btn');
const shortBreakBtn = document.getElementById('short-break-btn');
const longBreakBtn = document.getElementById('long-break-btn');

// Elementos de Carga
const topicSelect = document.getElementById('topic-select');
const topicNameInput = document.getElementById('topic-name-input');
const linkInput = document.getElementById('link-input');
const loadContentBtn = document.getElementById('load-content-btn');
const loadFeedback = document.getElementById('load-feedback');
const topicList = document.getElementById('topic-list');
const clearTopicsBtn = document.getElementById('clear-topics-btn');

// Elementos del Quiz
const quizOverlay = document.getElementById('quiz-overlay');
const quizTitle = document.getElementById('quiz-title');
const quizCounter = document.getElementById('quiz-counter');
const quizQuestion = document.getElementById('quiz-question');
const quizAnswerInput = document.getElementById('quiz-answer');
const submitAnswerBtn = document.getElementById('submit-answer-btn');
const quizFeedback = document.getElementById('quiz-feedback');


// --- 1. LÓGICA DEL TEMPORIZADOR ---

function actualizarDisplay() {
    const minutos = Math.floor(totalSegundos / 60);
    const segundos = totalSegundos % 60;
    const formatoMinutos = String(minutos).padStart(2, '0');
    const formatoSegundos = String(segundos).padStart(2, '0');
    display.textContent = `${formatoMinutos}:${formatoSegundos}`;
}

function iniciarTemporizador() {
    if (estaCorriendo) return;
    if (bancoContenido.length === 0) {
        alert("¡Por favor, primero carga al menos un tema de estudio!");
        return;
    }
    estaCorriendo = true;
    startBtn.classList.add('hidden');
    pauseBtn.classList.remove('hidden');
    intervalo = setInterval(() => {
        totalSegundos--;
        actualizarDisplay();
        if (totalSegundos < 0) {
            clearInterval(intervalo);
            estaCorriendo = false;
            display.textContent = "¡Sesión Completada!";
            pausarTemporizador();
            startBtn.textContent = 'Iniciar Siguiente Sesión';
        }
    }, 1000);
}

function pausarTemporizador() {
    clearInterval(intervalo); 
    estaCorriendo = false;
    startBtn.classList.remove('hidden');
    pauseBtn.classList.add('hidden');
}

function reiniciarTemporizador() {
    pausarTemporizador();
    totalSegundos = TIEMPOS[modoActual];
    actualizarDisplay();
    startBtn.textContent = 'Iniciar Sesión';
    penalizacionesAplicadas = 0; 
}

function cambiarModo(nuevoModo) {
    pausarTemporizador();
    modoActual = nuevoModo;
    totalSegundos = TIEMPOS[nuevoModo];
    actualizarDisplay();
    [pomodoroBtn, shortBreakBtn, longBreakBtn].forEach(btn => btn.classList.remove('active'));
    document.getElementById(`${nuevoModo}-mode-btn`).classList.add('active'); 
}


// --- 2. LÓGICA DE CARGA DE CONTENIDO (CONEXIÓN DIRECTA Y CORREGIDA A LA API) ---

async function cargarContenidoDinamico() {
    if (bancoContenido.length >= MAX_TEMAS) {
        loadFeedback.style.color = '#e74c3c';
        loadFeedback.textContent = `Límite alcanzado. Solo ${MAX_TEMAS} temas.`;
        return;
    }

    const topicName = topicNameInput.value.trim();
    const link = linkInput.value.trim();

    if (!topicName || !link) {
        loadFeedback.style.color = '#e74c3c';
        loadFeedback.textContent = "Debes rellenar el Nombre del Tema y el Link/Video.";
        return;
    }

    // --- INDICADOR DE CARGA ---
    loadFeedback.style.color = '#f39c12'; 
    loadFeedback.textContent = "Procesando material con IA... (Llamada DIRECTA a la API)";
    
    try {
        if (!GEMINI_API_KEY || GEMINI_API_KEY === "TU_CLAVE_API_DE_GEMINI_AQUI") {
             throw new Error("Por favor, inserta tu clave API real en la línea 5 del script.js.");
        }
        
        let preguntasGeneradas;
        
        // ----------------------------------------------------------------------
        // ✅ CÓDIGO CRÍTICO CORREGIDO (generationConfig y Limpiador de JSON)
        // ----------------------------------------------------------------------
        
        const promptText = `Actúa como un profesor riguroso. Analiza el contenido de esta fuente (${topicSelect.value}: ${link}). Genera 4 preguntas abiertas cortas, exigiendo una respuesta clave de una sola palabra o frase corta (Máximo 3 palabras). Formatea la respuesta estrictamente como un array de objetos JSON con las claves 'q' (pregunta) y 'a' (respuesta clave en minúsculas).`;

        const requestBody = {
            contents: [{ 
                role: "user", 
                parts: [{ text: promptText }] 
            }],
            // CLAVE CORREGIDA: Usamos 'generationConfig' para evitar el error "Unknown name"
            generationConfig: { 
                responseMimeType: "application/json"
            }
        };

        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody) 
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error("Error API:", errorData);
            const errorMessage = errorData.error?.message || `Error ${response.status}. Revisa si tu API key es correcta o si no tiene límites de uso.`;
            throw new Error(`Fallo de la API: ${errorMessage}`);
        }

        const rawResponse = await response.json();
        let jsonText = rawResponse.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (!jsonText) {
            throw new Error("La IA no devolvió una respuesta de texto. Intenta con una URL diferente.");
        }

        // PASO DE LIMPIEZA: Eliminar markdown y caracteres que causan "JSON inválido"
        jsonText = jsonText.replace(/```json|```/g, '').trim();
        
        preguntasGeneradas = JSON.parse(jsonText);
        
        // ----------------------------------------------------------------------

        if (!Array.isArray(preguntasGeneradas) || preguntasGeneradas.length !== 4) {
             throw new Error("La IA devolvió un formato incorrecto (no un array de 4 preguntas).");
        }


        // CREAR EL CONTENIDO CON LAS PREGUNTAS GENERADAS
        const nuevoContenido = {
            tema: topicName,
            tipo: topicSelect.value,
            link: link.includes('http') ? link : `https://${link}`, 
            preguntas: preguntasGeneradas 
        };
        
        bancoContenido.push(nuevoContenido);
        actualizarListaTemasUI();
        
        loadFeedback.style.color = '#2ecc71';
        loadFeedback.textContent = `✅ Tema '${nuevoContenido.tema}' cargado. ¡Quiz de IA generado sobre tu material!`;
        
        topicNameInput.value = '';
        linkInput.value = '';

    } catch (error) {
        loadFeedback.style.color = '#e74c3c';
        loadFeedback.textContent = `Error crítico de API: ${error.message}.`;
    }
}

function actualizarListaTemasUI() {
    topicList.innerHTML = '';
    bancoContenido.forEach(tema => {
        const li = document.createElement('li');
        li.textContent = `${tema.tema} (${tema.preguntas.length} preguntas - IA)`;
        topicList.appendChild(li);
    });
}

function limpiarTemas() {
    bancoContenido = [];
    actualizarListaTemasUI();
    loadFeedback.textContent = "Lista de temas limpiada.";
    loadFeedback.style.color = '#ecf0f1';
}


// --- 3. LÓGICA DE QUIZ / BLOQUEO INTELIGENTE ---

function mostrarCuestionario() {
    if (bancoContenido.length === 0) {
        alert("¡Debes cargar un tema de estudio antes de iniciar la interrupción!");
        return;
    }
    if (modoActual !== 'pomodoro' || !estaCorriendo) {
        alert("El quiz de interrupción solo aplica durante el tiempo de estudio (Pomodoro).");
        return;
    }
    
    pausarTemporizador(); 
    
    currentQuizQuestionIndex = 0;
    quizScore = 0;
    
    const indiceTema = Math.floor(Math.random() * bancoContenido.length);
    activeQuizTopic = bancoContenido[indiceTema];
    
    quizFeedback.textContent = '';
    quizOverlay.classList.remove('hidden'); 
    
    presentarPreguntaQuiz();
}

function presentarPreguntaQuiz() {
    const preguntaData = activeQuizTopic.preguntas[currentQuizQuestionIndex];
    
    quizTitle.textContent = `Demuestra tu Enfoque en: ${activeQuizTopic.tema}`;
    quizCounter.textContent = `Pregunta ${currentQuizQuestionIndex + 1} / 4`;
    quizQuestion.textContent = preguntaData.q;
    quizAnswerInput.value = '';
}

function comprobarRespuestaQuiz() {
    const respuestaUsuario = quizAnswerInput.value.trim().toLowerCase();
    const respuestaCorrecta = activeQuizTopic.preguntas[currentQuizQuestionIndex].a.toLowerCase();

    if (respuestaUsuario === respuestaCorrecta) {
        quizScore++; 
    }

    currentQuizQuestionIndex++; 

    if (currentQuizQuestionIndex >= 4) {
        finalizarQuiz();
    } else {
        presentarPreguntaQuiz();
    }
}

function finalizarQuiz() {
    quizOverlay.classList.add('hidden'); 
    
    // Regla: Éxito si responde 3/4 bien
    if (quizScore >= 3) {
        alert(`¡Éxito! Respondiste ${quizScore}/4 correctamente. La sesión Pomodoro ha finalizado.`);
        reiniciarTemporizador(); 
    } else {
        // Regla: Fallo, penalización de 10 min (máx 30 min)
        if (penalizacionesAplicadas < MAX_PENALIZACIONES) {
            penalizacionesAplicadas++;
            const penalizacionMinutos = 10;
            totalSegundos += penalizacionMinutos * 60; 
            
            alert(`❌ Fallaste (Puntuación: ${quizScore}/4). Se añaden ${penalizacionMinutos} minutos. (Penalización ${penalizacionesAplicadas}/${MAX_PENALIZACIONES})`);
            
            window.open(activeQuizTopic.link, '_blank'); 
            iniciarTemporizador();
        } else {
            alert(`❌ Fallaste (Puntuación: ${quizScore}/4). Ya alcanzaste el máximo de 30 minutos en penalizaciones.`);
            window.open(activeQuizTopic.link, '_blank');
            iniciarTemporizador();
        }
    }
}


// --- 4. CONEXIÓN DE EVENTOS ---
startBtn.addEventListener('click', iniciarTemporizador);
pauseBtn.addEventListener('click', pausarTemporizador);
resetBtn.addEventListener('click', reiniciarTemporizador);
pomodoroBtn.addEventListener('click', () => cambiarModo('pomodoro'));
shortBreakBtn.addEventListener('click', () => cambiarModo('descansoCorto'));
longBreakBtn.addEventListener('click', () => cambiarModo('descansoLargo'));
loadContentBtn.addEventListener('click', cargarContenidoDinamico);
clearTopicsBtn.addEventListener('click', limpiarTemas); 
distractionBtn.addEventListener('click', mostrarCuestionario);
submitAnswerBtn.addEventListener('click', comprobarRespuestaQuiz);

actualizarDisplay();