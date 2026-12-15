import {CATEGORY_CATALOG} from './category.js';
import {CEFR_COURSES} from './learningFlow.js';
import {isMastered} from './memoryEngine.js';
// Shared vocabulary catalog and local-first spaced-review utilities.
// Existing course JSON files are deliberately kept unchanged.
const BASE_CATALOG = [
  { id: 'eiken1_master', label: '検定1級（画像・音声付き400語）', short: '1級 · 400語', group: '英検対策', units: [
    { id: 'verb', label: '動詞 · 100語' }, { id: 'adjective', label: '形容詞 · 100語' },
    { id: 'noun', label: '名詞 · 100語' }, { id: 'phrasal_verb', label: '句動詞 · 100語' },
  ] },
  { id: 'eiken_4', label: '検定4級', short: '4級', group: '英検対策', units: [1,2].map(n => ({ id: String(n), label: 'Stage ' + n })) },
  { id: 'eiken_3', label: '検定3級', short: '3級', group: '英検対策', units: [1,2].map(n => ({ id: String(n), label: 'Stage ' + n })) },
  { id: 'eiken_pre2', label: '検定準2級', short: '準2級', group: '英検対策', units: [1, 2, 3].map(n => ({ id: String(n), label: 'Stage ' + n })) },
  { id: 'eiken_2', label: '検定2級', short: '2級', group: '英検対策', units: [1, 2, 3].map(n => ({ id: String(n), label: 'Stage ' + n })) },
  { id: 'eiken_pre1', label: '検定準1級', short: '準1級', group: '英検対策', units: [1, 2, 3].map(n => ({ id: String(n), label: 'Stage ' + n })) },
  { id: 'eiken_1', label: '検定1級（従来のStage教材）', short: '1級 Stage', group: '英検対策', units: [1, 2, 3].map(n => ({ id: String(n), label: 'Stage ' + n })) },
  { id: 'regular', label: '定期考査対策', short: '定期考査', group: '学校教材', units: [
    { id: 'regular', label: '第1回 KICK OFF' }, { id: 'regular2', label: '第2回 KICK OFF' },
    { id: 'regular3', label: '第3回 定期テスト（No.233–362）' },
    { id: 'regular4', label: '第4回 KICK OFF（Stage 4 / No.363–496）' },
    { id: 'regular5', label: '第5回 KICK OFF（Stage 5 / No.497–645）' },
  ] },
  { id: 'reading', label: '長文読解 語彙', short: '長文語彙', group: '学校教材', units: Array.from({ length: 15 }, (_, i) => ({ id: String(i + 1), label: 'Lesson ' + (i + 1) })) },
];
const generated=new Map(CATEGORY_CATALOG.map(c=>[c.id,c]));
const examOrder=['eiken_5','eiken_4','eiken_3','eiken_pre2','eiken_pre2plus','eiken_2','eiken_pre1','eiken_1','eiken1_master'];
export const CATALOG=[
 ...examOrder.flatMap(id=>{const old=BASE_CATALOG.find(c=>c.id===id),extra=generated.get(id);if(!extra)return old?[old]:[];return [{...old,...extra,units:[...extra.units,...(old?.units||[]).map(u=>({...u,label:u.label+' · 従来教材'}))]}];}),
 ...BASE_CATALOG.filter(c=>!examOrder.includes(c.id)),
 ...CEFR_COURSES.map(c=>generated.get(c.id)||c),
 ...CATEGORY_CATALOG.filter(c=>c.group!=='英検対策'&&c.group!=='CEFR・レベル別')
];

export const STORAGE_KEY = 'vocadash-learning-v2';
export const INTERVALS_DAYS = [0, 1, 3, 7, 14, 30, 60, 120];

export function firstUnit(courseId) {
  return (CATALOG.find(course => course.id === courseId) || CATALOG.find(course => course.id === 'eiken_2')).units[0].id;
}

export function sourcePath(courseId, unitId) {
  if (courseId === 'regular') return './data/' + unitId + '.json';
  if (courseId === 'reading') return './data/lesson' + unitId + '_30words.json';
  if (courseId === 'eiken1_master') {
    return './data/' + (unitId === 'phrasal_verb' ? 'eiken_phrasal_verb' : 'eiken1_' + unitId) + '.json';
  }
  return './data/' + courseId + '_stage' + unitId + '.json';
}

export function normalizeWords(raw, courseId, unitId) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, index) => {
    const choices = Array.isArray(item.choices) ? item.choices.map(String) : [];
    const correctIndex = Number(item.correct);
    const validIndex = Number.isInteger(correctIndex) && correctIndex >= 0 && correctIndex < choices.length ? correctIndex : 0;
    const word = String(item.targetWord || choices[validIndex] || '').trim();
    const detail = (item.word_details || []).find(d => String(d.word).toLowerCase() === word.toLowerCase());
    const meaning = String(item.meaning || detail?.meaning || item.dictionary?.[word] || '').trim();
    const prompt = String(item.english || '');
    const english = String(item.fullSentence || prompt.replace('________', word));
    const japanese = String(item.japanese || '').replace('________', meaning || '（空欄）');
    return {
      id: item.learningId || courseId + ':' + unitId + ':' + (item.id == null ? index : item.id),
      word, meaning, english, prompt, japanese, headword: item.headword || word, explanation: item.explanation || '',
      etymology: item.etymology || detail?.etymology || '',
      pronunciation: item.pronunciation || detail?.pronunciation || item.ipa || '',
      partOfSpeech:item.partOfSpeech||item.pos||detail?.partOfSpeech||detail?.pos||'',
      definition:item.definition||item.definitionEn||detail?.definitionEn||'',
      examples:Array.isArray(item.examples)?item.examples:[], imageHint:item.imageHint||'', draft:!!item.draft,
      image: item.image || '', audio: item.audio || '',
      relatedWords: item.relatedWords || detail?.relatedWords || item.related_words || detail?.related_words || [],
      synonyms: item.synonyms || detail?.synonyms || [],
      antonyms: item.antonyms || detail?.antonyms || [],
      wordFamily: item.wordFamily || detail?.wordFamily || item.word_family || detail?.word_family || [],
      collocations: item.collocations || detail?.collocations || [],
      choices, correctIndex, sourceIndex: index
    };
  }).filter(entry => entry.word);
}

export function assetImage(path) {
  if (!path) return '';
  const parts = path.split('/');
  const filename = parts.pop();
  const numericPrefix = filename.match(/^(\d+)\s/);
  if (numericPrefix) return parts.join('/') + '/' + numericPrefix[1] + '.webp';
  return path;
}

export function safeLoad(storageKey = STORAGE_KEY) {
  const empty = { records: {}, totalAnswers: 0, lastSelection: { courseId: 'eiken_2', unitId: '1' }, settings: { sound: true, speed: 0.85, questionCount: 10, randomOrder: false } };
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (!parsed || typeof parsed !== 'object') return empty;
    const course = CATALOG.find(c => c.id === parsed.lastSelection?.courseId) || CATALOG.find(c => c.id === 'eiken_2');
    const validUnit = course.units.find(u => u.id === parsed.lastSelection?.unitId);
    return {
      records: parsed.records && typeof parsed.records === 'object' && !Array.isArray(parsed.records) ? parsed.records : {},
      totalAnswers: Number.isFinite(parsed.totalAnswers) ? parsed.totalAnswers : 0,
      lastSelection: { courseId: course.id, unitId: validUnit?.id || course.units[0].id },
      lastMission: CATALOG.some(c=>c.id===parsed.lastMission?.courseId&&c.units.some(u=>u.id===parsed.lastMission?.unitId))?parsed.lastMission:null,
      settings: { ...empty.settings, ...(parsed.settings || {}) }
    };
  } catch {
    return empty;
  }
}

export function safeSave(store, storageKey = STORAGE_KEY) {
  try { localStorage.setItem(storageKey, JSON.stringify(store)); return true; }
  catch { return false; }
}

export function updateRecord(store, wordId, knew, now = Date.now()) {
  const old = store.records[wordId] || { seen: 0, correct: 0, wrong: 0, level: 0, dueAt: 0 };
  const level = knew ? Math.min((Number(old.level) || 0) + 1, INTERVALS_DAYS.length - 1) : 0;
  const next = {
    ...old,
    seen: (Number(old.seen) || 0) + 1,
    correct: (Number(old.correct) || 0) + (knew ? 1 : 0),
    wrong: (Number(old.wrong) || 0) + (knew ? 0 : 1),
    level, dueAt: now + INTERVALS_DAYS[level] * 86400000,
    lastSeenAt: now, lastCorrect: Boolean(knew)
  };
  return { ...store, totalAnswers: store.totalAnswers + 1, records: { ...store.records, [wordId]: next } };
}

export function isDue(record, now = Date.now()) {
  return record?.memory?.attempts>0 ? record.memory.dueAt<=now : Boolean(record && record.seen && (record.dueAt || 0) <= now);
}

export function summaryFor(words, records, now = Date.now()) {
  const known = words.filter(w => records[w.id]?.memory?.attempts>0 ? isMastered(records[w.id].memory,now) : (records[w.id]?.level || 0) >= 2).length;
  const seen = words.filter(w => (records[w.id]?.seen || 0) > 0 || (records[w.id]?.memory?.attempts || 0)>0).length;
  const due = words.filter(w => isDue(records[w.id], now)).length;
  const correct = words.reduce((acc, w) => acc + (records[w.id]?.correct || 0), 0);
  const wrong = words.reduce((acc, w) => acc + (records[w.id]?.wrong || 0), 0);
  return { total: words.length, known, seen, due, accuracy: correct + wrong ? Math.round(correct * 100 / (correct + wrong)) : 0 };
}

export function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}


/**
 * Split short labeled dialogues (A:/B:, Q:/A:, etc.) into turns.
 * Null means a normal sentence, so existing question layout is preserved.
 */
export function splitDialogueTurns(value) {
  const text = String(value ?? '').trim();
  const markers = [...text.matchAll(/(^|\s)([A-DQ])\s*:\s*/gi)].map(match => ({
    start: match.index + match[1].length,
    end: match.index + match[0].length,
    speaker: match[2]
  }));
  if (markers.length < 2 || markers[0].start !== 0 ||
      new Set(markers.map(marker => marker.speaker.toUpperCase())).size < 2) return null;

  const turns = markers.map((marker, index) => ({
    speaker: marker.speaker,
    text: text.slice(marker.end, markers[index + 1]?.start ?? text.length).trim()
  }));
  return turns.every(turn => turn.text) ? turns : null;
}


/** Reusable session selection. Count applies to both quizzes and study cards. */
export function makeSessionQueue(words, mode, records = {}, settings = {}) {
  const source = Array.isArray(words) ? words : [];
  let eligible = source;
  if (mode === 'quiz') eligible = source.filter(w => !String(w.id||'').startsWith('quiz:') || w.choices?.length===4);
  if (mode === 'review') eligible = source.filter(w => isDue(records[w.id]));
  if (mode === 'listening') eligible = source.filter(w => Boolean(w.image && w.audio));
  const random = settings.randomOrder === true || mode === 'quiz' || mode === 'listening' || mode === 'review';
  const ordered = random ? shuffled(eligible) : [...eligible];
  const count = Number(settings.questionCount);
  return Number.isInteger(count) && count > 0 ? ordered.slice(0, count) : ordered;
}


/**
 * Presentation-only target highlighting. Exact whole words (and multiword
 * phrases) are emphasized without touching substrings of unrelated words.
 * The original sentence, punctuation and spaces remain intact.
 */
export function splitTargetSegments(sentence, targetWord) {
  const text = String(sentence ?? '');
  const target = String(targetWord ?? '').trim();
  if (!target) return [{text, highlighted:false}];
  const escape = value => value.replace(/[()[\]{}.*+?^$|\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const wordChar = char => Boolean(char && /[\p{L}\p{N}_]/u.test(char));
  const boundary = (a,b) => !wordChar(text[a-1]) && !wordChar(text[b]);
  const ranges = [];
  const find = needle => {
    for (const match of text.matchAll(new RegExp(escape(needle), 'giu'))) {
      const a=match.index,b=a+match[0].length;
      if (boundary(a,b)) ranges.push([a,b]);
    }
  };
  if (target.includes('...')) {
    // Separable phrasal verbs: "get ... over with" -> get [the ordeal] over with.
    // Color only the phrasal-verb parts, not the inserted object.
    const parts = target.split(/\s*\.{3}\s*/).map(part=>part.trim()).filter(Boolean);
    if (parts.length===2) {
      const heads=[...text.matchAll(new RegExp(escape(parts[0]), 'giu'))];
      const tails=[...text.matchAll(new RegExp(escape(parts[1]), 'giu'))];
      let usedUntil=0;
      for (const head of heads) {
        const a=head.index,b=a+head[0].length;
        if (a<usedUntil || !boundary(a,b)) continue;
        const tail=tails.find(item=>{
          const c=item.index,d=c+item[0].length;
          if (c<=b || c-b>90 || !boundary(c,d)) return false;
          const between=text.slice(b,c).trim();
          return between.length>0 && between.split(/\s+/).length<=9;
        });
        if (!tail) continue;
        ranges.push([a,b],[tail.index,tail.index+tail[0].length]);
        usedUntil=tail.index+tail[0].length;
      }
    }
  } else {
    find(target);
    if (!ranges.length && /^[\p{L}]+$/u.test(target)) {
      // Highlight a regular inflected form when the dictionary form is absent
      // (pummel -> pummeled, invite -> inviting), but never a partial word.
      const base = target.toLowerCase();
      const candidates = new Set([
        base+'s',base+'es',base+'ed',base+'ing',
        base.endsWith('e')?base.slice(0,-1)+'ing':'',
        base.endsWith('e')?base+'d':'',
        base.endsWith('y')?base.slice(0,-1)+'ies':'',
        base.endsWith('y')?base.slice(0,-1)+'ied':''
      ]);
      candidates.delete('');
      for (const variant of candidates) find(variant);
    }
  }
  ranges.sort((a,b)=>a[0]-b[0] || b[1]-a[1]);
  if (!ranges.length) return [{text,highlighted:false}];
  const segments=[];
  let cursor=0;
  for (const [a,b] of ranges) {
    if (a<cursor) continue;
    if (a>cursor) segments.push({text:text.slice(cursor,a),highlighted:false});
    segments.push({text:text.slice(a,b),highlighted:true});
    cursor=b;
  }
  if (cursor<text.length) segments.push({text:text.slice(cursor),highlighted:false});
  return segments;
}
