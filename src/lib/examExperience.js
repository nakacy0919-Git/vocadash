import {bookConceptVisual} from './profileVisuals.js';
import {assetImage} from './learning.js';
import {shouldAutoAdvance,CORRECT_ADVANCE_MS} from './learningFlow.js';
export function examWordVisual(word){
 if(!word)return null;
 return bookConceptVisual(word)||(word.image?{src:assetImage(word.image),alt:word.word+' のイメージ'}:null);
}
export function examAutoAdvance(stage,correct,explanation){return correct===true&&(stage==='vocab'||shouldAutoAdvance(true,explanation))}
export const EXAM_ADVANCE_MS=Math.max(CORRECT_ADVANCE_MS,1050);
