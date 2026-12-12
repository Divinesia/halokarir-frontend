import {RefreshCw,ChevronLeft,ChevronRight,Pencil,Trash2,Eye,Search,X,Copy} from 'lucide-react';
import '../styles/HaloIconButton.css';
const icons={refresh:RefreshCw,previous:ChevronLeft,next:ChevronRight,edit:Pencil,delete:Trash2,preview:Eye,search:Search,reset:X,copy:Copy};
export default function HaloIconButton({icon,label,className='lb-button lb-outline',type='button',...props}){
 const Icon=icons[icon];
 return <button {...props} type={type} className={`${className} hk-icon-action`} title={label} aria-label={label}>{Icon&&<Icon size={18} aria-hidden="true" focusable="false"/>}</button>;
}
