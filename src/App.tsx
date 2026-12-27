import { useLearnovaqStore } from './store/useLearnovaqStore';
import { PublicSite } from './components/public/PublicSite';
import { SuperAdminPortal } from './components/portals/SuperAdminPortal';
import { SchoolAdminPortal } from './components/portals/SchoolAdminPortal';
import { TeacherPortal } from './components/portals/TeacherPortal';
import { StudentPortal } from './components/portals/StudentPortal';
import { ParentPortal } from './components/portals/ParentPortal';

export default function App() {
  const store = useLearnovaqStore();

  if (!store.currentUser) {
    return <PublicSite store={store} />;
  }

  switch (store.currentUser.role) {
    case 'super_admin':
      return <SuperAdminPortal store={store} />;
    case 'school_admin':
      return <SchoolAdminPortal store={store} />;
    case 'teacher':
      return <TeacherPortal store={store} />;
    case 'student':
      return <StudentPortal store={store} />;
    case 'parent':
      return <ParentPortal store={store} />;
    default:
      return <PublicSite store={store} />;
  }
}
