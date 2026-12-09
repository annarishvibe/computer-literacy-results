import { Link } from 'react-router-dom';
import { Screen } from '../components/Layout';
import { ChevronRightIcon } from '../components/Icons';

export function NotFoundPage() {
  return (
    <Screen>
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-md flex-col justify-center py-6">
        <div className="glass glass-strong animate-fade-up rounded-[32px] p-7 text-center">
          <p className="text-[64px] font-semibold leading-none tracking-tight text-brand-700/80">404</p>
          <h1 className="mt-2 text-[22px] font-semibold tracking-tight text-ink">Страница не найдена</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-ink/82">
            Возможно, ссылка устарела или адрес введён с ошибкой.
          </p>
          <Link to="/" className="btn btn-primary mt-5 h-[54px] w-full text-[15px]">
            На главный экран
            <ChevronRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Screen>
  );
}
