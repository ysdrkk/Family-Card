var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
if (!Element.prototype.__fcReplace)
    Element.prototype.__fcReplace = function () { while (this.firstChild)
        this.removeChild(this.firstChild); for (var i = 0; i < arguments.length; i++)
        this.appendChild(arguments[i]); };
'use strict';
const $ = id => document.getElementById(id), colors = ['r', 'y', 'g', 'b'], names = { r: '赤', y: '黄', g: '緑', b: '青' }, labels = { S: '⦸', R: '↺', D: '+2', W: '★', F: '+4' };
let s = null, view = null, me = 0, mode = 'solo', pc = null, dc = null, role = '', pending = null, timer = null, connected = false;
let humans = 1, total = 4, peers = new Map(), slot = 0, guestPeer = null, broken = false;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
} return a; };
function deck() { let a = [], id = 0; for (const c of colors) {
    for (const v of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'S', 'R', 'D'])
        for (let i = 0; i < (v === '0' ? 1 : 2); i++)
            a.push({ c, v, id: id++ });
} for (const v of ['W', 'F'])
    for (let i = 0; i < 4; i++)
        a.push({ c: 'w', v, id: id++ }); return shuffle(a); }
function draw(p, n) { while (n--) {
    if (!s.deck.length) {
        const discardTop = s.discard.pop();
        s.deck = shuffle(s.discard);
        s.discard = [discardTop];
    }
    if (s.deck.length)
        s.hands[p].push(s.deck.pop());
} }
const step = (p, n = 1) => (p + s.dir * n + s.hands.length * 2) % s.hands.length;
const discardTop = () => s.discard[s.discard.length - 1];
const legal = c => c.c === 'w' || c.c === s.color || c.v === discardTop().v;
function start(count, prev) { clearTimeout(timer); s = { deck: deck(), discard: [], hands: Array.from({ length: count }, () => []), scores: (prev === null || prev === void 0 ? void 0 : prev.scores) || Array(count).fill(0), round: ((prev === null || prev === void 0 ? void 0 : prev.round) || 0) + 1, dealer: prev ? (prev.dealer + 1) % count : 0, dir: 1, turn: 0, color: 'r', drawn: null, uno: [], danger: null, challenge: null, winner: null, over: false, log: 'ゲーム開始！' }; for (let p = 0; p < count; p++)
    draw(p, 7); s.turn = step(s.dealer); let c; do {
    c = s.deck.pop();
    if (c.v === 'F') {
        s.deck.unshift(c);
        shuffle(s.deck);
    }
} while (c.v === 'F'); s.discard.push(c); s.color = c.c; if (c.v === 'W')
    s.color = colors[Math.floor(Math.random() * 4)]; if (c.v === 'S')
    s.turn = step(s.turn); if (c.v === 'R') {
    s.dir = -1;
    s.turn = s.dealer;
} if (c.v === 'D') {
    draw(s.turn, 2);
    s.turn = step(s.turn);
} publish(); }
function finish(p) { s.winner = p; s.scores[p] += s.hands.reduce((sum, h) => sum + h.reduce((a, c) => a + (c.c === 'w' ? 50 : ['S', 'R', 'D'].includes(c.v) ? 20 : Number(c.v)), 0), 0); s.over = s.scores[p] >= 500; s.log = playerName(p) + 'の勝ち！'; s.danger = null; }
function playerName(p) { return p < humans ? 'プレイヤー' + (p + 1) : 'CPU ' + (p - humans + 1); }
function action(p, a) {
    if (!s || s.winner !== null)
        return;
    if (a.t === 'uno') {
        if (s.hands[p].length === 2 && s.turn === p) {
            s.uno[p] = true;
        }
        else if (s.hands[p].length === 1 && s.danger === p) {
            s.danger = null;
            s.log = playerName(p) + '：UNO!';
        }
        publish();
        return;
    }
    if (a.t === 'catch') {
        if (s.danger !== null && s.danger !== p) {
            draw(s.danger, 2);
            s.log = 'UNO宣言忘れ：2枚';
            s.danger = null;
            publish();
        }
        return;
    }
    if (s.turn !== p)
        return;
    if (s.challenge) {
        if (a.t !== 'challenge')
            return;
        s.danger = null;
        let q = s.challenge;
        s.challenge = null;
        if (a.y && q.bluff) {
            draw(q.from, 4);
            s.log = 'チャレンジ成功！';
            if (q.last) { }
        }
        else {
            draw(p, a.y ? 6 : 4);
            s.turn = step(p);
            s.log = a.y ? 'チャレンジ失敗：6枚' : '4枚引く';
            if (q.last)
                finish(q.from);
        }
        publish();
        return;
    }
    if (a.t === 'draw') {
        if (s.drawn !== null)
            return;
        s.danger = null;
        let before = s.hands[p].length;
        draw(p, 1);
        let c = s.hands[p][s.hands[p].length - 1];
        if (s.hands[p].length > before && c && legal(c)) {
            s.drawn = c.id;
            s.log = playerName(p) + 'が1枚引いた';
        }
        else {
            s.turn = step(p);
            s.uno[p] = false;
            s.log = playerName(p) + 'が引いてパス';
        }
        publish();
        return;
    }
    if (a.t === 'pass') {
        if (s.drawn === null)
            return;
        s.drawn = null;
        s.turn = step(p);
        s.uno[p] = false;
        s.danger = null;
        publish();
        return;
    }
    if (a.t !== 'play')
        return;
    let h = s.hands[p], i = h.findIndex(c => c.id === a.id);
    if (i < 0)
        return;
    let c = h[i];
    if (!legal(c) || (s.drawn !== null && s.drawn !== c.id) || (c.c === 'w' && !colors.includes(a.color)))
        return;
    s.danger = null;
    let bluff = c.v === 'F' && h.some(x => x.c === s.color);
    h.splice(i, 1);
    s.discard.push(c);
    s.color = c.c === 'w' ? a.color : c.c;
    s.drawn = null;
    s.log = playerName(p) + '：' + (labels[c.v] || c.v);
    if (h.length === 1 && !s.uno[p])
        s.danger = p;
    s.uno[p] = false;
    let n = step(p);
    if (c.v === 'R') {
        s.dir *= -1;
        n = s.hands.length === 2 ? p : step(p);
    }
    if (c.v === 'S')
        n = step(p, 2);
    if (c.v === 'D') {
        draw(n, 2);
        n = step(n);
    }
    s.turn = n;
    if (c.v === 'F') {
        s.challenge = { from: p, bluff, last: h.length === 0 };
    }
    else if (!h.length)
        finish(p);
    publish();
}
function snapshot(p) { return { hand: s.hands[p], counts: s.hands.map(h => h.length), scores: s.scores, round: s.round, turn: s.turn, color: s.color, top: discardTop(), remaining: s.deck.length, drawn: s.turn === p ? s.drawn : null, danger: s.danger, challenge: !!s.challenge, winner: s.winner, over: s.over, log: s.log, dir: s.dir, uno: !!s.uno[p] }; }
function publish() { view = snapshot(0); render(); if(mode === 'host') pushViews(); clearTimeout(timer); if (!broken && s.winner === null && s.turn >= humans) timer = setTimeout(cpu,850); }
function cpu() { if (!s || s.winner !== null || s.turn < humans || broken)
    return; let p = s.turn; if (s.danger !== null && s.danger !== p) {
    action(p, { t: 'catch' });
    return;
} if (s.challenge) {
    action(p, { t: 'challenge', y: Math.random() < .25 });
    return;
} let h = s.hands[p], choices = h.filter(c => legal(c) && (s.drawn === null || c.id === s.drawn) && !(c.v === 'F' && h.some(x => x.c === s.color))); if (choices.length) {
    if (h.length === 2 && !s.uno[p]) {
        action(p, { t: 'uno' });
        return;
    }
    let c = choices[0], color = colors.slice().sort((a, b) => h.filter(x => x.c === b).length - h.filter(x => x.c === a).length)[0];
    action(p, { t: 'play', id: c.id, color });
}
else
    action(p, { t: s.drawn === null ? 'draw' : 'pass' }); }
function send(a) { if(broken)return; if(mode==='guest') guestAction(a); else action(0,a); }
function card(c, click) { let b = document.createElement(click ? 'button' : 'div'); b.className = 'card ' + c.c; let t = document.createElement('span'); t.textContent = labels[c.v] || c.v; b.appendChild(t); if (click)
    b.onclick = click; return b; }
function render() { let v = view; if (!v)
    return; $('menu').hidden = true; $('game').hidden = false; const mine = v.turn === me, live = v.winner === null; $('round').textContent = 'Round ' + v.round; $('score').textContent = v.scores.map((x, i) => (i === me ? '自分' : playerName(i)) + ':' + x).join(' / '); $('opponents').__fcReplace(); v.counts.forEach((n, i) => { if (i === me)
    return; let e = document.createElement('div'); e.className = 'player ' + (v.turn === i ? 'active' : ''); e.textContent = playerName(i) + ' 🂠 ' + n + '枚'; $('opponents').appendChild(e); }); $('status').textContent = !live ? (v.winner === me ? 'あなたの勝ち！' : playerName(v.winner) + 'の勝ち！') + (v.over ? ' 500点達成！' : '') : mine ? 'あなたのターン！' : playerName(v.turn) + 'のターン'; $('discard').__fcReplace(card(v.top)); $('currentcolor').textContent = '色：' + names[v.color] + ' ' + (v.dir === 1 ? '↻' : '↺'); $('log').textContent = v.log; $('count').textContent = v.hand.length + '枚'; $('hand').__fcReplace(); for (const c of v.hand) {
    let b = card(c, () => { if (c.c === 'w') {
        pending = c.id;
        $('colorpick').hidden = false;
    }
    else
        send({ t: 'play', id: c.id }); });
    b.disabled = !live || !mine || v.challenge || !(c.c === 'w' || c.c === v.color || c.v === v.top.v) || (v.drawn !== null && v.drawn !== c.id);
    $('hand').appendChild(b);
} $('deck').disabled = !live || !mine || v.challenge || v.drawn !== null; $('pass').disabled = !live || !mine || v.drawn === null || v.challenge; $('uno').disabled = !live || !((mine && v.hand.length === 2 && !v.uno) || (v.hand.length === 1 && v.danger === me)); $('catch').disabled = !live || v.danger === null || v.danger === me; $('challenge').hidden = !live || !mine || !v.challenge; $('next').hidden = live || mode === 'guest'; $('next').textContent = v.over ? '新しいゲーム' : '次のラウンド'; $('colorpick').hidden = true; pending = null; }
$('solo').onclick = () => { mode = 'solo'; humans = 1; me = 0; start(1 + Number($('cpus').value)); };
$('deck').onclick = () => send({ t: 'draw' });
$('pass').onclick = () => send({ t: 'pass' });
$('uno').onclick = () => send({ t: 'uno' });
$('catch').onclick = () => send({ t: 'catch' });
$('yeschallenge').onclick = () => send({ t: 'challenge', y: true });
$('nochallenge').onclick = () => send({ t: 'challenge', y: false });
$('next').onclick = () => start(s.hands.length, s.over ? null : s);
document.querySelectorAll('[data-color]').forEach(b => b.onclick = () => { if (pending !== null)
    send({ t: 'play', id: pending, color: b.dataset.color }); });
$('exit').onclick = leave;
// Firebase REST transport, without modern SDK or WebRTC.
var account=null, authPending=null, room='', roster=[], pollTimer=null, stopped=false, sending=false, lastView='', revision=0, writeQueue=Promise.resolve(), active=false, errors=0;
function connStatus(t){$('connstatus').textContent=t; if(active && errors) $('log').textContent=t;}
function request(url,method,body,form){var opts={method:method,cache:'no-store'};if(body!==undefined){opts.headers={'Content-Type':form?'application/x-www-form-urlencoded':'application/json'};opts.body=form?body:JSON.stringify(body);}return fetch(url,opts).then(function(r){return r.text().then(function(t){var x;try{x=JSON.parse(t);}catch(e){throw Error('通信応答が不正です');}if(!r.ok)throw Error((x&&x.error&&(x.error.message||x.error))||('HTTP '+r.status));return x;});});}
function token(){if(account&&Date.now()<account.until)return Promise.resolve(account);if(authPending)return authPending;var cfg=window.FC_CONFIG;if(!cfg||!cfg.apiKey||!/^https:\/\/[^/]+\.(firebaseio\.com|firebasedatabase\.app)\/?$/.test(cfg.databaseURL))return Promise.reject(Error('Firebaseの設定がまだです。説明書を確認してください。'));var p=account?request('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(cfg.apiKey),'POST','grant_type=refresh_token&refresh_token='+encodeURIComponent(account.refresh),true):request('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+encodeURIComponent(cfg.apiKey),'POST',{returnSecureToken:true});authPending=p.then(function(x){account={uid:x.localId||x.user_id,token:x.idToken||x.id_token,refresh:x.refreshToken||x.refresh_token,until:Date.now()+Number(x.expiresIn||x.expires_in)*1000-60000};authPending=null;return account;},function(e){authPending=null;throw e;});return authPending;}
function db(path,method,value){return token().then(function(a){return request(window.FC_CONFIG.databaseURL.replace(/\/$/,'')+'/rooms/'+room+(path?'/'+path:'')+'.json?auth='+encodeURIComponent(a.token),method||'GET',value);});}
function lock(r){role=r;mode=r;$('connect').hidden=false;$('hostcontrols').hidden=r!=='host';$('joincontrols').hidden=r!=='guest';['host','join','solo','humanCount','totalCount'].forEach(function(id){$(id).disabled=true;});}
function unlock(){role='';mode='solo';$('connect').hidden=true;['host','join','solo','humanCount','totalCount'].forEach(function(id){$(id).disabled=false;});}
function leave(){stopped=true;clearTimeout(timer);clearTimeout(pollTimer);if(mode==='host'&&room){db('','DELETE').then(function(){location.reload();},function(){location.reload();});}else if(mode==='guest'&&room&&account&&!active){db('members/'+account.uid,'DELETE').then(function(){location.reload();},function(){location.reload();});}else location.reload();}
$('resetLobby').onclick=leave;
function fail(e){errors++;connStatus('通信エラー: '+e.message);}
function newRoom(attempt){var bytes=new Uint32Array(1);crypto.getRandomValues(bytes);room=String(100000+bytes[0]%900000);return db('meta','PUT',{host:account.uid,humans:humans,total:total,created:{'.sv':'timestamp'},started:false}).catch(function(e){if(attempt<3&&/permission/i.test(e.message))return newRoom(attempt+1);throw e;});}
$('host').onclick=function(){humans=Number($('humanCount').value);total=Number($('totalCount').value);if(humans>total){alert('合計人数は人間の人数以上にしてください');return;}lock('host');connStatus('部屋を作成中…');token().then(function(){return newRoom(0);}).then(function(){roster=[account.uid];$('roomnumber').textContent=room;connStatus('番号を家族に伝えてください。');poll();},function(e){unlock();$('bootStatus').textContent='通信エラー: '+e.message;});};
$('join').onclick=function(){lock('guest');connStatus('親の6桁の部屋番号を入力してください。');};
$('accept').onclick=function(){var n=$('roominput').value.trim();if(!/^\d{6}$/.test(n)){connStatus('6桁の数字を入力してください。');return;}room=n;$('accept').disabled=true;connStatus('参加中…');db('meta').then(function(m){if(!m||m.started||Date.now()-m.created>14400000)throw Error('部屋がないか、すでに開始しています');return db('members/'+account.uid,'PUT',true);}).then(function(){connStatus('参加申請済み。親が開始するまでお待ちください。');poll();},function(e){$('accept').disabled=false;connStatus('参加できません: '+e.message);});};
function schedule(){if(!stopped)pollTimer=setTimeout(poll,active?1000:1500);}
function poll(){if(stopped)return;var job;if(mode==='host'){job=active?db('actions').then(function(all){var chain=Promise.resolve();roster.slice(1).forEach(function(uid,i){if(all&&typeof all[uid]==='string'){chain=chain.then(function(){return db('actions/'+uid,'DELETE').then(function(){var a;try{a=JSON.parse(all[uid]);}catch(e){return;}var old=revision;if(a.rev===revision&&a.data&&typeof a.data.t==='string')action(i+1,a.data);if(old===revision)pushViews();});});}});return chain;}):db('members').then(function(m){roster=[account.uid].concat(Object.keys(m||{}).filter(function(uid){return uid!==account.uid;}).sort());$('roomstatus').textContent='参加者 '+roster.length+' / '+humans+' 人（CPU '+(total-humans)+' 人）';$('begin').disabled=roster.length!==humans;});}else{job=db('views/'+account.uid).then(function(raw){if(typeof raw==='string'&&raw!==lastView){lastView=raw;view=JSON.parse(raw);revision=view.rev;humans=view.humans;me=view.me;active=true;sending=false;render();}else if(!active){connStatus('参加済み。親が開始するまでお待ちください。');}});}job.then(function(){errors=0;schedule();},function(e){fail(e);schedule();});}
$('begin').onclick=function(){if(roster.length!==humans||active)return;$('begin').disabled=true;clearTimeout(pollTimer);db('meta/started','PUT',true).then(function(){return db('members').then(function(m){roster=[account.uid].concat(Object.keys(m||{}).filter(function(uid){return uid!==account.uid;}).sort());if(roster.length!==humans){return db('meta/started','PUT',false).then(function(){connStatus('参加人数が一致しません。');poll();});}active=true;me=0;start(total);poll();});}).catch(function(e){fail(e);poll();});};
function pushViews(){revision++;var patch={};roster.slice(1).forEach(function(uid,i){var p=i+1;patch[uid]=JSON.stringify(Object.assign(snapshot(p),{humans:humans,me:p,rev:revision}));});writeQueue=writeQueue.catch(function(){}).then(function(){return db('views','PATCH',patch);}).catch(function(e){fail(e);});}
function guestAction(a){if(sending)return;sending=true;db('actions/'+account.uid,'PUT',JSON.stringify({rev:revision,data:a})).then(function(){setTimeout(function(){sending=false;},3000);},function(e){sending=false;fail(e);});}
$('bootStatus').textContent='準備完了 · Ver.2.5';
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js?v=25').catch(function(){});
