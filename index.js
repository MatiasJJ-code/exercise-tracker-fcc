// index.js - Exercise Tracker Microservice
const express = require('express');
const app = express();
const cors = require('cors');
const bodyParser = require('body-parser');

// Configuración
app.use(cors());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.static('public'));

// ============ BASE DE DATOS EN MEMORIA ============
let users = []; // Array de usuarios
let userIdCounter = 1;

// Helper: Generar ID único (simple)
const generateId = () => {
  return (userIdCounter++).toString();
};

// Helper: Formatear fecha (toDateString es CLAVE)
const formatDate = (dateString) => {
  if (!dateString || dateString.trim() === '') {
    return new Date().toDateString(); // Fecha actual si no se proporciona
  }
  
  // Intentar parsear la fecha
  const date = new Date(dateString);
  
  // Si la fecha es inválida, usar fecha actual
  if (isNaN(date.getTime())) {
    return new Date().toDateString();
  }
  
  return date.toDateString(); // "Mon Jan 01 1990"
};

// Helper: Buscar usuario por ID
const findUserById = (id) => {
  return users.find(user => user._id === id);
};

// Helper: Verificar si username ya existe
const usernameExists = (username) => {
  return users.some(user => user.username.toLowerCase() === username.toLowerCase());
};

// ============ RUTA PRINCIPAL ============
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});

// ============ ENDPOINTS DE LA API ============

// 1. POST /api/users - Crear usuario
app.post('/api/users', (req, res) => {
  console.log('📝 POST /api/users recibido');
  console.log('📦 Body recibido:', req.body);
  
  const { username } = req.body;
  
  // Validación: username requerido
  if (!username || username.trim() === '') {
    console.log('❌ Error: Username vacío');
    return res.json({ error: 'Username is required' });
  }
  
  const trimmedUsername = username.trim();
  
  // Validación: username único
  if (usernameExists(trimmedUsername)) {
    console.log('❌ Error: Username ya existe:', trimmedUsername);
    return res.json({ error: 'Username already exists' });
  }
  
  // Crear nuevo usuario
  const newUser = {
    _id: generateId(),
    username: trimmedUsername,
    log: []  // Array vacío para ejercicios
  };
  
  // Guardar en "base de datos"
  users.push(newUser);
  
  console.log('✅ Usuario creado exitosamente:', newUser);
  console.log('👥 Total de usuarios:', users.length);
  
  // Responder en formato EXACTO que requiere FreeCodeCamp
  res.json({
    username: newUser.username,
    _id: newUser._id
  });
});

// 2. GET /api/users - Listar todos los usuarios
app.get('/api/users', (req, res) => {
  console.log('📋 GET /api/users solicitado');
  console.log('👥 Usuarios totales:', users.length);
  
  // Crear array simplificado de usuarios
  const userList = users.map(user => ({
    username: user.username,
    _id: user._id
  }));
  
  res.json(userList);
});

// 3. POST /api/users/:_id/exercises - Agregar ejercicio
app.post('/api/users/:_id/exercises', (req, res) => {
  console.log('🏃‍♂️ POST /api/users/:_id/exercises recibido');
  console.log('📦 Params:', req.params);
  console.log('📦 Body:', req.body);
  
  const { _id } = req.params;
  const { description, duration, date } = req.body;
  
  // Buscar usuario
  const user = findUserById(_id);
  if (!user) {
    console.log('❌ Error: Usuario no encontrado ID:', _id);
    return res.json({ error: 'User not found' });
  }
  
  // Validar datos requeridos
  if (!description || description.trim() === '') {
    console.log('❌ Error: Descripción vacía');
    return res.json({ error: 'Description is required' });
  }
  
  // Validar duración
  const durationNum = parseInt(duration);
  if (!duration || isNaN(durationNum) || durationNum <= 0) {
    console.log('❌ Error: Duración inválida:', duration);
    return res.json({ error: 'Duration must be a positive number' });
  }
  
  // Crear objeto de ejercicio
  const exercise = {
    description: description.trim(),
    duration: durationNum,
    date: formatDate(date)  // Usar helper para formatear fecha
  };
  
  console.log('📝 Ejercicio creado:', exercise);
  
  // Agregar ejercicio al log del usuario
  user.log.push(exercise);
  
  console.log('✅ Ejercicio agregado a usuario:', user.username);
  console.log('📊 Total ejercicios de', user.username + ':', user.log.length);
  
  // Responder en formato EXACTO que requiere FreeCodeCamp
  res.json({
    _id: user._id,
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date
  });
});

// 4. GET /api/users/:_id/logs - Obtener log con filtros
app.get('/api/users/:_id/logs', (req, res) => {
  console.log('📊 GET /api/users/:_id/logs solicitado');
  console.log('📦 Params:', req.params);
  console.log('🔍 Query params:', req.query);
  
  const { _id } = req.params;
  const { from, to, limit } = req.query;
  
  // Buscar usuario
  const user = findUserById(_id);
  if (!user) {
    console.log('❌ Error: Usuario no encontrado ID:', _id);
    return res.json({ error: 'User not found' });
  }
  
  console.log('👤 Usuario encontrado:', user.username);
  console.log('📝 Total ejercicios sin filtrar:', user.log.length);
  
  // Copiar log para aplicar filtros sin modificar original
  let filteredLog = [...user.log];
  
  // Aplicar filtro 'from' (fecha desde)
  if (from) {
    const fromDate = new Date(from);
    console.log('🔍 Aplicando filtro FROM:', fromDate);
    
    if (!isNaN(fromDate.getTime())) {
      filteredLog = filteredLog.filter(exercise => {
        const exerciseDate = new Date(exercise.date);
        return exerciseDate >= fromDate;
      });
    }
    console.log('📊 Ejercicios después de FROM:', filteredLog.length);
  }
  
  // Aplicar filtro 'to' (fecha hasta)
  if (to) {
    const toDate = new Date(to);
    console.log('🔍 Aplicando filtro TO:', toDate);
    
    if (!isNaN(toDate.getTime())) {
      filteredLog = filteredLog.filter(exercise => {
        const exerciseDate = new Date(exercise.date);
        return exerciseDate <= toDate;
      });
    }
    console.log('📊 Ejercicios después de TO:', filteredLog.length);
  }
  
  // Aplicar filtro 'limit'
  if (limit) {
    const limitNum = parseInt(limit);
    console.log('🔍 Aplicando filtro LIMIT:', limitNum);
    
    if (!isNaN(limitNum) && limitNum > 0) {
      filteredLog = filteredLog.slice(0, limitNum);
    }
    console.log('📊 Ejercicios después de LIMIT:', filteredLog.length);
  }
  
  // Preparar respuesta
  const response = {
    _id: user._id,
    username: user.username,
    count: filteredLog.length,
    log: filteredLog.map(exercise => ({
      description: exercise.description,
      duration: exercise.duration,
      date: exercise.date
    }))
  };
  
  console.log('✅ Log enviado. Ejercicios:', response.count);
  res.json(response);
});

// ============ INICIAR SERVIDOR ============
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Exercise Tracker escuchando en puerto ${PORT}`);
  console.log(`Usuarios registrados: ${users.length}`);
});