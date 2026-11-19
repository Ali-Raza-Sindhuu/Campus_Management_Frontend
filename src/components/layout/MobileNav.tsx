import { NavLink } from 'react-router-dom';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { navigation } from '@/data/university';
import { setMobileNavOpen, selectIsMobileNavOpen } from '@/store/slices/uiSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { ApplyLink } from '@/components/shared/ApplyLink';

export function MobileNav() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector(selectIsMobileNavOpen);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => dispatch(setMobileNavOpen(open))}>
      <SheetContent side="right" className="w-full bg-white font-sans sm:max-w-sm">
        <SheetHeader>
          <SheetTitle className="text-left text-slate-950">Menu</SheetTitle>
        </SheetHeader>
        <nav aria-label="Mobile" className="mt-6 flex flex-col">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => dispatch(setMobileNavOpen(false))}
              className={({ isActive }) =>
                `border-b border-slate-900/10 py-4 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isActive ? 'font-medium text-primary' : 'text-slate-700'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <ApplyLink
          withArrow
          className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 pl-5 pr-2 text-sm font-medium text-slate-900 hover:bg-primary-soft"
          onNavigate={() => dispatch(setMobileNavOpen(false))}
        />
      </SheetContent>
    </Sheet>
  );
}
