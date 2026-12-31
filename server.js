const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_, res) => res.json({ ok: true, app: "Новогодний движ — 2027" }));

const rooms = new Map();
const code = () => Math.random().toString(36).slice(2, 6).toUpperCase();
const safe = s => String(s || "").trim().slice(0, 28);
function publicState(room) {
  return {
    code: room.code, status: room.status, round: room.round, questionIndex: room.questionIndex,
    currentQuestion: room.currentQuestion ? {
      category: room.currentQuestion.category, text: room.currentQuestion.text,
      options: room.currentQuestion.options, number: room.currentQuestion.number,
      total: room.currentQuestion.total, points: room.currentQuestion.points,
      revealed: room.revealed, correctIndex: room.revealed ? room.currentQuestion.correctIndex : null,
      answerText: room.revealed ? room.currentQuestion.answerText : null
    } : null,
    teams: [...room.teams.values()].map(t => ({ id:t.id, name:t.name, members:t.members, score:t.score,
      submitted: room.answers.has(t.id) })),
    categories: room.categories.map(c => ({name:c.name, count:c.questions.length})),
    answers: room.revealed ? [...room.answers.entries()].map(([teamId,a])=>({teamId, choice:a.choice, correct:a.correct})) : [],
    pointsAwarded: !!room.pointsAwarded,
    leaderboard: [...room.teams.values()].map(t=>({id:t.id,name:t.name,score:t.score})).sort((a,b)=>b.score-a.score)
  };
}
function emitRoom(room) { io.to(room.code).emit("state", publicState(room)); }
const quiz = [
 {name:"Новогодняя классика",questions:[
  ["Какой салат чаще всего называют главным новогодним салатом?",["Оливье","Цезарь","Винегрет","Греческий"],0],
  ["Как зовут внучку Деда Мороза?",["Метелица","Снегурочка","Снежана","Зима"],1],
  ["Сколько ударов курантов отсчитывают в полночь?",["10","11","12","13"],2],
  ["Какой фрукт стал символом новогоднего стола?",["Яблоко","Мандарин","Груша","Персик"],1],
  ["Как называется украшенная нить из лампочек?",["Мишура","Гирлянда","Серпантин","Лента"],1],
  ["Какой день наступает сразу после 31 декабря?",["2 января","1 февраля","1 января","30 декабря"],2],
  ["Что обычно кладут под ёлку?",["Подарки","Книги","Посуда","Обувь"],0],
  ["Как называется зимний персонаж из снега?",["Домовой","Снеговик","Леший","Русалка"],1]
 ]},
 {name:"Кино, мультфильмы и музыка",questions:[
  ["Как называется фильм, в котором Кевин остаётся один дома?",["Один дома","Эльф","Гринч","Полярный экспресс"],0],
  ["В каком мультфильме звучит песня «Расскажи, Снегурочка»?",["Простоквашино","Ну, погоди!","Маша и Медведь","Ёжик в тумане"],1],
  ["Как называется балет Чайковского, популярный зимой?",["Лебединое озеро","Щелкунчик","Спящая красавица","Жизель"],1],
  ["Из какого фильма песня «Пять минут»?",["Ирония судьбы","Карнавальная ночь","Чародеи","Морозко"],1],
  ["Кто создал мультфильм «Зима в Простоквашино»?",["Союзмультфильм","Disney","Pixar","DreamWorks"],0],
  ["Как зовут оленя с красным носом?",["Рудольф","Олаф","Бэмби","Доннер"],0],
  ["В каком фильме герои летят в новогоднюю ночь в Ленинград?",["Карнавальная ночь","Ирония судьбы","Чародеи","Ёлки"],1],
  ["Какая песня начинается словами «В лесу родилась…»?",["Берёзка","Ёлочка","Звёздочка","Снежинка"],1]
 ]},
 {name:"Логика и загадки",questions:[
  ["Зимой и летом одним цветом. Что это?",["Сугроб","Ёлка","Снеговик","Лёд"],1],
  ["Что можно увидеть с закрытыми глазами?",["Сон","Картину","Снег","Солнце"],0],
  ["Чем больше из неё берёшь, тем больше она становится. Что это?",["Коробка","Яма","Сумка","Гора"],1],
  ["У какого месяца 28 дней?",["Только у февраля","У всех","У января","Ни у какого"],1],
  ["Что принадлежит вам, но другие используют чаще?",["Имя","Телефон","Дом","Подарок"],0],
  ["Что становится мокрым, пока сушит?",["Полотенце","Фен","Солнце","Батарея"],0],
  ["Сколько месяцев имеют 30 дней?",["4","5","6","7"],0],
  ["Что можно сломать, даже не касаясь?",["Обещание","Стекло","Игрушку","Лёд"],0]
 ]},
 {name:"Всё вперемешку",questions:[
  ["Как называется северное сияние?",["Аврора","Комета","Мираж","Затмение"],0],
  ["Сколько цветов обычно в радуге?",["5","6","7","8"],2],
  ["Какой город называют культурной столицей России?",["Казань","Санкт-Петербург","Сочи","Тула"],1],
  ["Какой напиток делают из какао?",["Лимонад","Какао","Квас","Морс"],1],
  ["Как называется боязнь числа 13?",["Арахнофобия","Трискайдекафобия","Акрофобия","Клаустрофобия"],1],
  ["Какая планета известна своими кольцами?",["Марс","Венера","Сатурн","Меркурий"],2],
  ["Сколько сторон у шестиугольника?",["5","6","7","8"],1],
  ["Как называется самая короткая ночь в году в Северном полушарии?",["Зимнее солнцестояние","Летнее солнцестояние","Равноденствие","Полярная ночь"],1]
 ]}
];

io.on("connection", socket => {
 socket.on("createRoom", ({hostName}, cb) => {
  let roomCode; do { roomCode=code(); } while(rooms.has(roomCode));
  const hostKey=crypto.randomUUID();
  const room={code:roomCode,hostId:socket.id,hostKey,hostName:safe(hostName)||"Ведущий",status:"lobby",
   teams:new Map(),categories:quiz.map(c=>({name:c.name,questions:c.questions})),round:0,questionIndex:-1,
   currentQuestion:null,revealed:false,pointsAwarded:false,answers:new Map()};
  rooms.set(roomCode,room);socket.join(roomCode);socket.data={roomCode,role:"host"};
  cb({ok:true,code:roomCode,hostKey,state:publicState(room)});
 });
 socket.on("rejoinHost",({roomCode,hostKey},cb)=>{
  const room=rooms.get(String(roomCode||"").toUpperCase());
  if(!room||!hostKey||room.hostKey!==hostKey)return cb({ok:false,error:"Сессия ведущего не найдена. Создайте новую комнату."});
  room.hostId=socket.id;socket.join(room.code);socket.data={roomCode:room.code,role:"host"};
  cb({ok:true,state:publicState(room)});
 });
 socket.on("getState",cb=>{
  const room=rooms.get(socket.data.roomCode);
  if(!room||!socket.data.role)return cb({ok:false,error:"Нет активной игровой сессии."});
  cb({ok:true,state:publicState(room)});
 });
 socket.on("joinRoom", ({roomCode,teamName,members}, cb) => {
  const room=rooms.get(String(roomCode||"").toUpperCase());
  if(!room) return cb({ok:false,error:"Комната не найдена. Проверьте код."});
  if(room.status!=="lobby") return cb({ok:false,error:"Регистрация уже закрыта."});
  if(room.teams.size>=20) return cb({ok:false,error:"Достигнут лимит команд."});
  const name=safe(teamName); if(name.length<2) return cb({ok:false,error:"Название команды должно быть не короче 2 символов."});
  if([...room.teams.values()].some(t=>t.name.toLowerCase()===name.toLowerCase())) return cb({ok:false,error:"Такое название уже занято."});
  const id=crypto.randomUUID(); const team={id,name,members:Math.max(2,Math.min(4,Number(members)||2)),score:0};
  room.teams.set(id,team);socket.join(room.code);socket.data={roomCode:room.code,role:"team",teamId:id};
  cb({ok:true,teamId:id,teamName:name,code:room.code});emitRoom(room);
 });
 socket.on("joinScreen",({roomCode},cb)=>{
  const room=rooms.get(String(roomCode||"").toUpperCase());
  if(!room)return cb({ok:false,error:"Комната не найдена. Проверьте код."});
  socket.join(room.code);socket.data={roomCode:room.code,role:"screen"};
  cb({ok:true,code:room.code,state:publicState(room)});
 });
 socket.on("rejoinTeam",({roomCode,teamId},cb)=>{
  const room=rooms.get(String(roomCode||"").toUpperCase());const t=room?.teams.get(teamId);
  if(!room||!t)return cb({ok:false,error:"Не удалось восстановить команду. Подключитесь заново."});
  socket.join(room.code);socket.data={roomCode:room.code,role:"team",teamId};cb({ok:true,teamName:t.name});emitRoom(room);
 });
 socket.on("hostStart",cb=>{
  const room=rooms.get(socket.data.roomCode);if(!room||socket.data.role!=="host")return cb?.({ok:false,error:"Сессия ведущего не найдена."});
  if(room.teams.size<2)return cb({ok:false,error:"Нужно зарегистрировать хотя бы две команды."});
  room.status="playing";room.round=0;room.questionIndex=0;setQuestion(room);emitRoom(room);cb({ok:true});
 });
 socket.on("nextQuestion",cb=>{
  const room=rooms.get(socket.data.roomCode);if(!room||socket.data.role!=="host")return cb?.({ok:false,error:"Сессия ведущего не найдена."});
  if(!room.currentQuestion)return cb?.({ok:false,error:"Нет активного вопроса."});
  if(!room.revealed)return cb({ok:false,error:"Сначала покажите правильный ответ."});
  if(!room.pointsAwarded)return cb({ok:false,error:"Сначала начислите очки командам."});
  const qs=room.categories[room.round].questions;
  if(room.questionIndex<qs.length-1)room.questionIndex++;
  else if(room.round<room.categories.length-1){room.round++;room.questionIndex=0;}
  else {room.status="finished";room.currentQuestion=null;emitRoom(room);return cb({ok:true,finished:true});}
  setQuestion(room);emitRoom(room);cb({ok:true});
 });
 socket.on("revealAnswer",cb=>{
  const room=rooms.get(socket.data.roomCode);
  if(!room||socket.data.role!=="host"||!room.currentQuestion)return cb?.({ok:false,error:"Нет активной игры."});
  if(room.revealed)return cb?.({ok:true});
  room.revealed=true;
  for(const [id,a] of room.answers){a.correct=a.choice===room.currentQuestion.correctIndex;if(a.correct)a.points=room.currentQuestion.points;}
  emitRoom(room);cb?.({ok:true});
 });
 socket.on("submitAnswer",({choice},cb)=>{
  const room=rooms.get(socket.data.roomCode);const teamId=socket.data.teamId;
  if(!room||socket.data.role!=="team")return cb({ok:false,error:"Команда не найдена."});
  if(room.status!=="playing"||room.revealed)return cb({ok:false,error:"Приём ответов закрыт."});
  if(room.answers.has(teamId))return cb({ok:false,error:"Ответ уже отправлен."});
  if(!Number.isInteger(choice)||choice<0||choice>3)return cb({ok:false,error:"Некорректный ответ."});
  room.answers.set(teamId,{choice,correct:null,points:0});cb({ok:true});emitRoom(room);
 });
 socket.on("awardCorrect",cb=>{
  const room=rooms.get(socket.data.roomCode);
  if(!room||socket.data.role!=="host"||!room.revealed)return cb?.({ok:false,error:"Сначала покажите правильный ответ."});
  if(room.pointsAwarded)return cb?.({ok:true,alreadyAwarded:true});
  for(const [id,a] of room.answers){if(a.correct&&!a.awarded){const t=room.teams.get(id);if(t){t.score+=room.currentQuestion.points;a.awarded=true;}}}
  room.pointsAwarded=true;emitRoom(room);cb?.({ok:true});
 });
 socket.on("adjustScore",({teamId,delta})=>{
  const room=rooms.get(socket.data.roomCode);if(!room||socket.data.role!=="host")return;
  const t=room.teams.get(teamId);if(!t)return;t.score=Math.max(0,t.score+Math.max(-500,Math.min(500,Number(delta)||0)));emitRoom(room);
 });
 socket.on("hostState",cb=>{const room=rooms.get(socket.data.roomCode);if(room&&socket.data.role==="host")cb(publicState(room));});
 socket.on("disconnect",()=>{});
});
function setQuestion(room){
 const q=room.categories[room.round].questions[room.questionIndex];
 room.currentQuestion={category:room.categories[room.round].name,text:q[0],options:q[1],correctIndex:q[2],
 answerText:q[1][q[2]],number:room.questionIndex+1,total:room.categories[room.round].questions.length,points:10+room.round*5};
 room.answers.clear();room.revealed=false;room.pointsAwarded=false;
}
const port=process.env.PORT||3000;server.listen(port,()=>console.log("Новогодний движ запущен на "+port));
