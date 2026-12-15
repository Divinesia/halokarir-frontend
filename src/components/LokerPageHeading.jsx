import {useLocation} from 'react-router-dom';
import {useAppStore} from '../store/appStore';
import {navigationTitle} from '../utils/lokerNavigationLabels';
export default function LokerPageHeading({title,description,actions,children,titleOverride}){
 const {pathname}=useLocation();const en=useAppStore(s=>s.lang)==='en';
 return <div className="lb-workspace-heading"><div className="lb-heading-copy"><h1>{titleOverride||navigationTitle(pathname,en,title)}</h1>{description&&<p className="lb-muted">{description}</p>}{children}</div>{actions&&<div className="lb-heading-actions">{actions}</div>}</div>;
}
