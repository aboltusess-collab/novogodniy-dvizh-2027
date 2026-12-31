const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_, res) => res.json({ ok: true, app: "Новогодний движ — 2027" }));
const rooms = new Map();
const makeCode = () => { let value; do { value = crypto.randomBytes(3).toString("hex").slice(0, 4).toUpperCase(); } while (rooms.has(value)); return value; };
const safe = value => String(value || "").trim().replace(/\s+/g, " ").slice(0, 28);
const quiz = [
 {name:"Разогрев мозга",questions:[
  ["Какой месяц открывает календарный год?",["Декабрь","Январь","Март","Февраль"],1],
  ["Сколько ударов курантов традиционно отсчитывают наступление Нового года?",["10","11","12","13"],2],
  ["Как зовут внучку Деда Мороза?",["Метелица","Снежана","Снегурочка","Зима"],2],
  ["Какой овощ обычно становится носом снеговика?",["Картофель","Морковь","Огурец","Свёкла"],1],
  ["Как называется украшенная электрическими лампочками нить?",["Мишура","Серпантин","Гирлянда","Дождик"],2]
 ]},
 {name:"Новый год вокруг света",questions:[
  ["В какой стране в новогоднюю ночь съедают 12 виноградин под бой часов?",["Испания","Япония","Канада","Египет"],0],
  ["Как называется традиционное японское украшение из сосны и бамбука у входа в дом?",["Кадомацу","Оригами","Кимоно","Танабата"],0],
  ["В какой стране находится город Сидней, известный новогодним фейерверком у гавани?",["Новая Зеландия","Австралия","ЮАР","Ирландия"],1],
  ["В какой стране есть новогодняя традиция разбивать старую посуду у дверей на удачу?",["Дания","Португалия","Исландия","Греция"],0],
  ["В какой из этих стран Новый год приходится на лето?",["Норвегия","Россия","Австралия","Финляндия"],2]
 ]},
 {name:"Угадай мелодию",questions:[
  ["Какая песня начинается словами «В лесу родилась…»?",["Берёзка","Ёлочка","Снежинка","Звёздочка"],1],
  ["Кто исполняет песню «Happy New Year»?",["Queen","ABBA","Boney M.","The Beatles"],1],
  ["Из какого мультфильма песня «Расскажи, Снегурочка»?",["Маша и Медведь","Ну, погоди!","Простоквашино","Винни-Пух"],1],
  ["Как называется песня, в которой поётся «Пять минут, пять минут…»?",["Пять минут","Кабы не было зимы","Три белых коня","Звенит январская вьюга"],0],
  ["Кто исполняет хит «All I Want for Christmas Is You»?",["Adele","Madonna","Mariah Carey","Taylor Swift"],2]
 ]},
 {name:"Кино и мультфильмы",questions:[
  ["Как называется фильм, в котором мальчик Кевин остаётся один дома?",["Эльф","Один дома","Гринч","Полярный экспресс"],1],
  ["В каком фильме Женя Лукашин по ошибке попадает в Ленинград?",["Карнавальная ночь","Ирония судьбы, или С лёгким паром!","Чародеи","Ёлки"],1],
  ["Как зовут снеговика из мультфильма «Холодное сердце»?",["Олаф","Свен","Кристофф","Маршмеллоу"],0],
  ["Как зовут зелёного героя, который пытается украсть Рождество?",["Шрек","Гринч","Халк","Йети"],1],
  ["Как называется мультфильм про дядю Фёдора, Матроскина и Шарика зимой?",["Зима в Простоквашино","Каникулы Бонифация","Падал прошлогодний снег","Умка"],0]
 ]},
 {name:"Логика и загадки",questions:[
  ["Зимой и летом одним цветом. Что это?",["Сугроб","Ёлка","Снеговик","Лёд"],1],
  ["Что можно увидеть с закрытыми глазами?",["Картину","Сон","Снег","Солнце"],1],
  ["Чем больше из неё берёшь, тем больше она становится. Что это?",["Коробка","Яма","Сумка","Гора"],1],
  ["У какого месяца есть 28 дней?",["Только у февраля","У всех месяцев","Только у января","Ни у какого"],1],
  ["Что принадлежит вам, но другие люди используют чаще?",["Ваше имя","Ваш телефон","Ваш дом","Ваш подарок"],0]
 ]},
 {name:"Правда или миф?",questions:[
  ["В Австралии Новый год встречают летом.",["Правда","Миф"],0],
  ["У осьминога три сердца.",["Правда","Миф"],0],
  ["Снег состоит из белого вещества.",["Правда","Миф"],1],
  ["В високосном году 366 дней.",["Правда","Миф"],0],
  ["У пингвинов есть колени.",["Правда","Миф"],0]
 ]},
 {name:"Музыкальный микс",questions:[
  ["Какой дуэт песен звучит в первом мешапе?",["«Кабы не было зимы» + «Три белых коня»","«В лесу родилась ёлочка» + «Пять минут»","«Песенка о медведях» + «Улыбка»","«Катюша» + «Подмосковные вечера»"],1],
  ["Какой дуэт песен нужно узнать во втором миксе?",["«Звенит январская вьюга» + «Снежинка»","«Прекрасное далеко» + «Крылатые качели»","«Расскажи, Снегурочка» + «Песенка Деда Мороза»","«Три белых коня» + «Если б не было зимы»"],2],
  ["Какие две мелодии объединены в третьем миксе?",["«Миллион алых роз» + «Арлекино»","«Калинка» + «Ой, мороз, мороз»","«Чунга-Чанга» + «Антошка»","«Песенка мамонтёнка» + «Облака»"],1],
  ["Какой новогодний дуэт спрятан в четвёртом миксе?",["«Jingle Bells» + «Let It Snow»","«Feliz Navidad» + «Jingle Bell Rock»","«Happy New Year» + «Last Christmas»","«Wonderful Dream» + «Snowman»"],2],
  ["Какой набор из двух песен звучит в финальном миксе?",["«Ёлочка» + «Last Christmas»","«Три белых коня» + «Jingle Bells»","«Пять минут» + «Happy New Year»","«Снежинка» + «Let It Snow»"],2]
 ]},
 {name:"Что намешала нейросеть?",questions:[
  ["Какие два блюда объединены на картинке?",["Пицца + блины","Борщ + мороженое","Суши + салат оливье","Пельмени + вафли"],2,"🍣🥗" ,"/images/food1.svg"],
  ["Из каких блюд получился этот необычный гибрид?",["Хот-дог + торт","Паста + арбуз","Бургер + пельмени","Шаурма + сырники"],2,"🍔🥟" ,"/images/food2.svg"],
  ["Что нейросеть объединила в одном десерте?",["Мороженое + суши","Медовик + пончики","Чизкейк + борщ","Эклеры + пицца"],1,"🍯🍩" ,"/images/food3.svg"],
  ["Какая пара блюд спрятана в этом сочетании?",["Оливье + шашлык","Роллы + хот-дог","Тако + спагетти","Пирог + картофель фри"],2,"🌮🍝" ,"/images/food4.svg"],
  ["Из чего сделано это фантазийное блюдо?",["Пельмени + мороженое","Круассан + пицца","Блины + бургер","Суп + пончики"],1,"🥐🍕" ,"/images/food5.svg"]
 ]}
];
function currentQuestion(room){const q=room.rounds[room.round].questions[room.questionIndex];return{category:room.rounds[room.round].name,text:q[0],options:q[1],visual:q[3]||null,image:q[4]||null,number:room.questionIndex+1,total:room.rounds[room.round].questions.length,points:10};}
function stopQuestionTimer(room){if(room.timer)clearTimeout(room.timer);room.timer=null;room.timerEndsAt=null;room.acceptingAnswers=false;}
function startQuestionTimer(room){stopQuestionTimer(room);room.acceptingAnswers=true;room.timerEndsAt=Date.now()+30000;room.timer=setTimeout(()=>{room.acceptingAnswers=false;room.timer=null;emitRoom(room);},30000);}
function publicState(room){const answers=room.status==="playing"?room.submissions[room.round][room.questionIndex]:new Map();return{code:room.code,status:room.status,round:room.round,questionIndex:room.questionIndex,roundCount:room.rounds.length,currentQuestion:room.status==="playing"?currentQuestion(room):null,teams:[...room.teams.values()].map(t=>({id:t.id,name:t.name,members:t.members,score:t.score,submitted:answers.has(t.id)})),answeredCount:answers.size,timerEndsAt:room.timerEndsAt,acceptingAnswers:room.acceptingAnswers,roundReview:room.roundReview,leaderboard:[...room.teams.values()].map(t=>({id:t.id,name:t.name,score:t.score})).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,"ru")),categories:room.rounds.map(r=>({name:r.name,count:r.questions.length}))};}
function emitRoom(room){io.to(room.code).emit("state",publicState(room));}
function isHost(socket,room){return!!room&&socket.data.role==="host"&&socket.data.roomCode===room.code;}
io.on("connection",socket=>{
 socket.on("createRoom",({hostName}={},cb=()=>{})=>{const code=makeCode(),hostKey=crypto.randomUUID(),rounds=quiz.map(r=>({name:r.name,questions:r.questions}));const room={code,hostId:socket.id,hostKey,hostName:safe(hostName)||"Ведущий",status:"lobby",teams:new Map(),rounds,round:0,questionIndex:0,submissions:rounds.map(r=>r.questions.map(()=>new Map())),roundReview:null,timer:null,timerEndsAt:null,acceptingAnswers:false};rooms.set(code,room);socket.join(code);socket.data={roomCode:code,role:"host"};cb({ok:true,code,hostKey,state:publicState(room)});});
 socket.on("rejoinHost",({roomCode,hostKey}={},cb=()=>{})=>{const room=rooms.get(String(roomCode||"").toUpperCase());if(!room||!hostKey||room.hostKey!==hostKey)return cb({ok:false,error:"Сессия ведущего не найдена. Создайте новую комнату."});room.hostId=socket.id;socket.join(room.code);socket.data={roomCode:room.code,role:"host"};cb({ok:true,state:publicState(room)});emitRoom(room);});
 socket.on("joinRoom",({roomCode,teamName,members}={},cb=()=>{})=>{const room=rooms.get(String(roomCode||"").toUpperCase());if(!room)return cb({ok:false,error:"Комната не найдена. Проверьте код."});if(room.status!=="lobby")return cb({ok:false,error:"Игра уже началась. Регистрация закрыта."});if(room.teams.size>=30)return cb({ok:false,error:"Достигнут лимит в 30 команд."});const name=safe(teamName);if(name.length<2)return cb({ok:false,error:"Название команды должно быть не короче двух символов."});if([...room.teams.values()].some(t=>t.name.toLowerCase()===name.toLowerCase()))return cb({ok:false,error:"Такое название уже занято. Придумайте другое."});const id=crypto.randomUUID(),team={id,name,members:Math.max(2,Math.min(4,Number(members)||2)),score:0};room.teams.set(id,team);socket.join(room.code);socket.data={roomCode:room.code,role:"team",teamId:id};cb({ok:true,teamId:id,teamName:name,code:room.code});emitRoom(room);});
 socket.on("rejoinTeam",({roomCode,teamId}={},cb=()=>{})=>{const room=rooms.get(String(roomCode||"").toUpperCase()),team=room&&room.teams.get(teamId);if(!room||!team)return cb({ok:false,error:"Команда не найдена. Войдите заново по коду комнаты."});socket.join(room.code);socket.data={roomCode:room.code,role:"team",teamId};cb({ok:true,teamName:team.name,state:publicState(room)});emitRoom(room);});
 socket.on("joinScreen",({roomCode}={},cb=()=>{})=>{const room=rooms.get(String(roomCode||"").toUpperCase());if(!room)return cb({ok:false,error:"Комната не найдена. Проверьте код."});socket.join(room.code);socket.data={roomCode:room.code,role:"screen"};cb({ok:true,state:publicState(room)});});
 socket.on("getState",(_payload,cb=()=>{})=>{const room=rooms.get(socket.data.roomCode);if(!room||!socket.data.role)return cb({ok:false,error:"Нет активной игровой сессии."});cb({ok:true,state:publicState(room)});});
 socket.on("hostStart",(_payload,cb=()=>{})=>{const room=rooms.get(socket.data.roomCode);if(!isHost(socket,room))return cb?.({ok:false,error:"Сессия ведущего не найдена."});if(room.status!=="lobby")return cb?.({ok:false,error:"Игра уже запущена."});if(room.teams.size<2)return cb?.({ok:false,error:"Нужно минимум две команды."});room.status="playing";room.round=0;room.questionIndex=0;room.roundReview=null;startQuestionTimer(room);emitRoom(room);cb?.({ok:true});});
 socket.on("submitAnswer",({choice}={},cb=()=>{})=>{const room=rooms.get(socket.data.roomCode),teamId=socket.data.teamId;if(!room||socket.data.role!=="team"||!room.teams.has(teamId))return cb({ok:false,error:"Команда не найдена. Переподключитесь к игре."});if(room.status!=="playing"||!room.acceptingAnswers||Date.now()>=room.timerEndsAt){room.acceptingAnswers=false;return cb({ok:false,error:"Время на ответ закончилось."});}const q=room.rounds[room.round].questions[room.questionIndex];if(!Number.isInteger(choice)||choice<0||choice>=q[1].length)return cb({ok:false,error:"Выберите один из вариантов."});const answers=room.submissions[room.round][room.questionIndex];if(answers.has(teamId))return cb({ok:false,error:"Ответ этой команды уже принят."});answers.set(teamId,choice);cb({ok:true});emitRoom(room);});
 socket.on("nextQuestion",(_payload,cb=()=>{})=>{const room=rooms.get(socket.data.roomCode);if(!isHost(socket,room))return cb?.({ok:false,error:"Нет прав ведущего."});if(room.status!=="playing")return cb?.({ok:false,error:"Сейчас нельзя перейти к следующему вопросу."});const total=room.rounds[room.round].questions.length;if(room.questionIndex<total-1){room.questionIndex++;startQuestionTimer(room);emitRoom(room);return cb?.({ok:true,roundFinished:false});}stopQuestionTimer(room);const questions=room.rounds[room.round].questions;const review=questions.map((q,index)=>{const correctIndex=q[2],answers=room.submissions[room.round][index],correctCount=[...answers.values()].filter(choice=>choice===correctIndex).length;const teamAnswers=[...answers.entries()].map(([teamId,choice])=>({teamId,teamName:room.teams.get(teamId)?.name||"Команда",choice,answerText:q[1][choice],correct:choice===correctIndex}));for(const[teamId,choice]of answers)if(choice===correctIndex){const team=room.teams.get(teamId);if(team)team.score+=10;}return{number:index+1,text:q[0],correctIndex,answerText:q[1][correctIndex],correctCount,teamAnswers};});room.roundReview={round:room.round,name:room.rounds[room.round].name,questions:review};room.status="roundResults";emitRoom(room);cb?.({ok:true,roundFinished:true});});
 socket.on("nextRound",(_payload,cb=()=>{})=>{const room=rooms.get(socket.data.roomCode);if(!isHost(socket,room))return cb?.({ok:false,error:"Нет прав ведущего."});if(room.status!=="roundResults")return cb?.({ok:false,error:"Сначала завершите текущий раунд."});if(room.round>=room.rounds.length-1){stopQuestionTimer(room);room.status="finished";emitRoom(room);return cb?.({ok:true,finished:true});}room.round++;room.questionIndex=0;room.roundReview=null;room.status="playing";startQuestionTimer(room);emitRoom(room);cb?.({ok:true});});
});
const port=process.env.PORT||3000;server.listen(port,()=>console.log("Новогодний движ — 2027 запущен на порту "+port));
