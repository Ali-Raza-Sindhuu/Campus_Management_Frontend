export function PermissionDenied({ message = 'You do not have permission to view this content.' }: { message?: string }) {
  return (
    <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      {message}
    </div>
  );
}
