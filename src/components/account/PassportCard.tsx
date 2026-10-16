import { generatePassportNumber } from "@/lib/queries/profile";
import { Badge } from "@/components/ui/Badge";

export function PassportCard({ user, ownedCount = 0 }: any) {
  const passportNumber = generatePassportNumber(user.id);
  const initials = (user.displayName || user.name).trim().charAt(0).toUpperCase();

  return (
    <div className="rounded-[3px] border border-ink/15 bg-bone p-6 relative overflow-hidden">
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: 'radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)',
        backgroundSize: '8px 8px'
      }} />
      <div className="relative grid md:grid-cols-3 gap-6">
        <div className="flex flex-col items-center md:items-start">
          <div className="relative">
            <svg width="100" height="100" viewBox="0 0 100 100" className="text-brand">
              <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
              {Array.from({ length: 12 }, (_, i) => (
                <circle
                  key={i}
                  cx="50"
                  cy="50"
                  r="1.5"
                  fill="currentColor"
                  transform={`rotate(${(i * 30)} 50 50) translate(0 -40)`}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="w-16 h-16 rounded-full object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-ink/10 flex items-center justify-center font-display text-xl">
                  {initials}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="md:col-span-2 space-y-3">
          <h1 className="font-display text-2xl md:text-3xl">{user.displayName || user.name}</h1>
          {user.handle && <p className="text-sm text-stone">@{user.handle}</p>}
          {user.location && <p className="text-sm">{user.location}</p>}
          <p className="text-xs font-mono text-stone">PASSPORT • {passportNumber}</p>
          <p className="text-xs font-mono text-stone">Member since {new Date(user.createdAt).toLocaleDateString()}</p>
          {user.bio && <p className="text-sm text-stone mt-2">{user.bio}</p>}
          <div className="flex gap-3 flex-wrap mt-4">
            <Badge tone="brand">Bronze</Badge>
            <span className="text-xs font-mono text-stone">{user.points || 0} / 100 pts</span>
          </div>
        </div>
      </div>
    </div>
  );
}
