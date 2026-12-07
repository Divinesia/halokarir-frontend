import {placeholderParts} from '../utils/letterPlaceholders.mjs';
// Render as React text, not HTML. Marking is presentation-only.
export default function LetterPlaceholderText({text}){
 return placeholderParts(text).map((part,i)=>part.placeholder?<mark key={i} className="hk-placeholder-mark">{part.text}</mark>:part.text);
}
