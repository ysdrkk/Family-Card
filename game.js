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
function publish() { var _a; view = snapshot(0); render(); if (mode === 'host')
    for (const [p, q] of peers)
        if (((_a = q.ch) === null || _a === void 0 ? void 0 : _a.readyState) === 'open')
            q.ch.send(JSON.stringify({ type: 'state', data: Object.assign(Object.assign({}, snapshot(p)), { humans, me: p }) })); clearTimeout(timer); if (!broken && s.winner === null && s.turn >= humans)
    timer = setTimeout(cpu, 850); }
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
function send(a) { var _a; if (broken)
    return; if (mode === 'guest') {
    if (((_a = guestPeer === null || guestPeer === void 0 ? void 0 : guestPeer.ch) === null || _a === void 0 ? void 0 : _a.readyState) === 'open')
        guestPeer.ch.send(JSON.stringify({ type: 'action', data: a }));
}
else
    action(0, a); }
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
$('exit').onclick = () => { clearTimeout(timer); for (const q of peers.values())
    q.pc.close(); guestPeer === null || guestPeer === void 0 ? void 0 : guestPeer.pc.close(); location.reload(); };
function connStatus(t) { $('connstatus').textContent = t; }
function lobby() { const ready = [...peers.values()].filter(q => { var _a; return ((_a = q.ch) === null || _a === void 0 ? void 0 : _a.readyState) === 'open'; }).length; $('roomstatus').textContent = `接続済み ${ready + 1} / ${humans} 人（CPU ${total - humans} 人）`; $('begin').disabled = ready !== humans - 1 || broken; $('invite').disabled = slot >= humans - 1 || [...peers.values()].some(q => { var _a; return ((_a = q.ch) === null || _a === void 0 ? void 0 : _a.readyState) !== 'open'; }); }
function lost(q) { var _a; if (!q.opened)
    return; broken = true; clearTimeout(timer); connStatus('通信が切れました。ページを再読み込みしてやり直してください。'); $('log').textContent = '通信が切れました。終了して再接続してください。'; if (mode === 'host')
    for (const x of peers.values())
        if (((_a = x.ch) === null || _a === void 0 ? void 0 : _a.readyState) === 'open')
            x.ch.send(JSON.stringify({ type: 'stop' })); }
function makePeer(p) { const q = { p, pc: new RTCPeerConnection({ iceServers: [] }), ch: null, opened: false }; q.pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(q.pc.connectionState))
    lost(q); }; q.pc.ondatachannel = e => channel(q, e.channel); return q; }
function channel(q, ch) { q.ch = ch; ch.onopen = () => { q.opened = true; if (role === 'host') {
    connStatus('プレイヤー' + (q.p + 1) + ' 接続完了');
    lobby();
}
else
    connStatus('接続完了。親がゲームを開始するまでお待ちください。'); }; ch.onclose = () => lost(q); ch.onmessage = e => { try {
    const m = JSON.parse(e.data);
    if (role === 'host' && m.type === 'action' && s && !broken && m.data && typeof m.data.t === 'string')
        action(q.p, m.data);
    if (role === 'guest' && m.type === 'state' && !broken) {
        view = m.data;
        humans = view.humans;
        me = view.me;
        render();
    }
    if (m.type === 'stop' && role === 'guest')
        lost(q);
}
catch (err) {
    console.error(err);
} }; }
function gathering(pc) {
    return __awaiter(this, void 0, void 0, function* () { if (pc.iceGatheringState === 'complete')
        return; yield new Promise(resolve => { const done = () => { pc.removeEventListener('icegatheringstatechange', check); clearTimeout(t); resolve(); }, check = () => { if (pc.iceGatheringState === 'complete')
        done(); }, t = setTimeout(done, 7000); pc.addEventListener('icegatheringstatechange', check); }); });
}
function encode(o) { return btoa(JSON.stringify(o)); }
function decode(t) { return JSON.parse(atob(t.trim())); }
function output(q) {
    return __awaiter(this, void 0, void 0, function* () { yield gathering(q.pc); $('out').value = encode({ slot: q.p, desc: { type: q.pc.localDescription.type, sdp: q.pc.localDescription.sdp } }); });
}
function init(r) { role = r; $('resetLobby').hidden = false; $('connect').hidden = false; $('host').disabled = true; $('join').disabled = true; $('solo').disabled = true; $('humanCount').disabled = true; $('totalCount').disabled = true; }
$('host').onclick = () => { humans = Number($('humanCount').value); total = Number($('totalCount').value); if (humans > total) {
    alert('合計人数は人間の人数以上にしてください');
    return;
} init('host'); mode = 'host'; $('hostcontrols').hidden = false; connStatus('招待コードを作成し、1人ずつ接続してください。'); $('accept').disabled = true; lobby(); };
$('invite').onclick = () => __awaiter(void 0, void 0, void 0, function* () { try {
    $('invite').disabled = true;
    slot++;
    const q = makePeer(slot);
    peers.set(slot, q);
    channel(q, q.pc.createDataChannel('family'));
    $('in').value = '';
    $('out').value = '';
    $('accept').disabled = true;
    connStatus('招待コードを作成中…');
    yield q.pc.setLocalDescription(yield q.pc.createOffer());
    yield output(q);
    $('accept').disabled = false;
    $('accept').textContent = '返信コードで接続';
    connStatus('プレイヤー' + (slot + 1) + ' にコードを送って、返信コードを下に貼ってください。');
}
catch (e) {
    connStatus('エラー：' + e.message + '。再読み込みしてください。');
} });
$('join').onclick = () => { init('guest'); mode = 'guest'; connStatus('親から受け取った招待コードを貼ってください。'); $('accept').textContent = '返信コードを作る'; };
$('accept').onclick = () => __awaiter(void 0, void 0, void 0, function* () { try {
    const d = decode($('in').value);
    if (!Number.isInteger(d.slot) || d.slot < 1 || d.slot > 9)
        throw Error('コードが不正です');
    if (role === 'host') {
        if (d.slot !== slot || d.desc.type !== 'answer')
            throw Error('招待した相手の返信コードを貼ってください');
        const q = peers.get(slot);
        yield q.pc.setRemoteDescription(d.desc);
        $('accept').disabled = true;
        connStatus('接続待ち…');
    }
    else {
        if (d.desc.type !== 'offer')
            throw Error('招待コードを貼ってください');
        guestPeer === null || guestPeer === void 0 ? void 0 : guestPeer.pc.close();
        const q = guestPeer = makePeer(d.slot);
        yield q.pc.setRemoteDescription(d.desc);
        yield q.pc.setLocalDescription(yield q.pc.createAnswer());
        yield output(q);
        $('accept').disabled = true;
        connStatus('返信コードを親に送ってください。');
    }
}
catch (e) {
    connStatus('接続エラー：' + e.message);
} });
$('begin').onclick = () => { if ([...peers.values()].filter(q => { var _a; return ((_a = q.ch) === null || _a === void 0 ? void 0 : _a.readyState) === 'open'; }).length === humans - 1 && !broken) {
    me = 0;
    start(total);
} };
$('copy').onclick = () => __awaiter(void 0, void 0, void 0, function* () { try {
    yield navigator.clipboard.writeText($('out').value);
    connStatus('コピーしました。相手に送ってください。');
}
catch (_a) {
    $('out').select();
    connStatus('選択したコードを手動でコピーしてください。');
} });
$('share').onclick = () => __awaiter(void 0, void 0, void 0, function* () { try {
    yield navigator.share({ text: $('out').value });
}
catch (_a) { } });
$('resetLobby').onclick = () => { for (const q of peers.values())
    q.pc.close(); guestPeer === null || guestPeer === void 0 ? void 0 : guestPeer.pc.close(); location.reload(); };
$('bootStatus').textContent = '準備完了 · Ver.2.4';
if ('serviceWorker' in navigator)
    navigator.serviceWorker.register('sw.js?v=24').catch(console.warn);
