import React from 'react';
const drawings={
 vocab:<><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/><path d="M6 9h3m-3 3h3m6-3h3m-3 3h3"/></>,
 speak:<><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11v1a6 6 0 0 0 12 0v-1M12 18v3m-3 0h6"/></>,
 grammar:<><path d="M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h4"/><path d="m15 16 1 1 3-3"/></>,
 reading:<><path d="M5 3h11l3 3v15H5zM15 3v4h4M8 10h8m-8 3h8m-8 3h5"/></>,
 listening:<><path d="M4 14v-3a8 8 0 1 1 16 0v3"/><rect x="3" y="12" width="4" height="7" rx="2"/><rect x="17" y="12" width="4" height="7" rx="2"/><path d="M17 19c0 2-2 2-5 2"/></>,
 writing:<><path d="M4 20h16M6 16l1-4L17 2l4 4-10 10-5 1Zm9-12 4 4"/></>,
 email:<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
 dialogue:<><path d="M3 4h14v10H9l-4 3v-3H3zM10 16h5l4 3v-3h2V9h-2"/></>,
 final:<><path d="M8 3h8v7a4 4 0 0 1-8 0V3ZM8 5H4v2c0 3 2 4 4 4m8-6h4v2c0 3-2 4-4 4m-4 3v5m-4 2h8m-6-2h4"/><path d="m12 6 .6 1.5 1.6.2-1.2 1 .4 1.6-1.4-.9-1.4.9.4-1.6-1.2-1 1.6-.2Z"/></>,
 mini:<><path d="M5 4h14v16H5zM8 8h5m-5 4h3m-3 4h3m4-5 2 2 3-4"/></>,
 full:<><path d="M4 5h13v15H4zM7 2h13v15M7 9h7m-7 3h7m-7 3h4"/></>,
 retry:<><path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/><path d="m9 12 2 2 4-4"/></>
};
export default function ExamLibraryIcon({name}){return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{drawings[name]||drawings.vocab}</svg>}
