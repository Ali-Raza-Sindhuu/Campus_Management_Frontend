/** Hidden field bots fill and humans never see. The API accepts the request silently and stores nothing. */
export function Honeypot({ register }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>Website<input type="text" tabIndex={-1} autoComplete="off" {...register('website')} /></label>
    </div>
  );
}
