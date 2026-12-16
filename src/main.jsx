import React, {lazy, Suspense} from 'react';
import ReactDOM from 'react-dom/client';
import LibraryRepairNotice from './components/LibraryRepairNotice.jsx';
const LibraryUpdateNotice=lazy(()=>import('./components/LibraryUpdateNotice.jsx'));
const CompleteLibrary=lazy(()=>import('./components/CompleteLibrary.jsx'));
const VocaDash = lazy(() => import('./VocaDash.jsx'));
const ExamQuest=lazy(()=>import('./components/ExamQuest.jsx'));
const LinkedVocaSheet=lazy(()=>import('./LinkedVocaSheet.jsx'));
const Classroom=lazy(()=>import('./classroom/Classroom.jsx'));
const ClassroomLearning=lazy(()=>import('./classroom/Classroom.jsx').then(m=>({default:m.ClassroomLearning})));
const params = new URLSearchParams(location.search);
const classroomRequested = params.has('classroom') || params.has('join') || params.has('assignment');
const classroomEnabled = import.meta.env.DEV || import.meta.env.VITE_CLASSROOM_ENABLED === 'true';
function ClassroomPending(){return <main className="classroom auth"><p className="eyebrow">VOCADASH CLASSROOM</p><h1>Classroomは公開準備中です</h1><p>学校の学習記録を安全に保存するため、アカウント作成・ログインはまだ利用できません。</p><a href="/">通常の語彙学習へ</a></main>;}
const Screen = params.has('completeLibrary') && !classroomRequested ? CompleteLibrary : classroomRequested && !classroomEnabled ? ClassroomPending : params.has('classroom') || params.has('join') ? Classroom : params.has('assignment') ? ClassroomLearning : params.has('vocasheet') ? LinkedVocaSheet : params.has('examQuest') ? ExamQuest : VocaDash;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><Suspense fallback={<main style={{minHeight:"100dvh",display:"grid",placeContent:"center",textAlign:"center",color:"#42644b",background:"#faf6eb"}}><strong style={{fontSize:30}}>VocaDash</strong><small role="status">ライブラリーを開いています…</small></main>}><Screen /></Suspense>{!classroomRequested&&<LibraryRepairNotice/>}{!classroomRequested&&!params.has('completeLibrary')&&import.meta.env.VITE_LIBRARY_ORIGIN&&<Suspense fallback={null}><LibraryUpdateNotice/></Suspense>}</React.StrictMode>
);
