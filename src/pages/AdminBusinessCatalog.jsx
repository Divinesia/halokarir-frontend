import {useAppStore} from '../store/appStore';
import AdminManualOffers315 from '../components/AdminManualOffers315';
export default function AdminBusinessCatalog(){const en=useAppStore(s=>s.lang)==='en';return <AdminManualOffers315 en={en} expanded/>;}
