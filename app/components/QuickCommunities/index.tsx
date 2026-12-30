import { useEffect, useMemo, useState, JSX } from 'react';
import { loadCommunities, type Community } from '../../utils/communities';
import { normalizeSearchText } from '../../utils/search';

const PREFERRED_COMMUNITIES: string[][] = [
  ['Comunidad de Madrid', 'Madrid'],
  ['Cataluña', 'Catalunya'],
  ['Andalucía'],
  [
    'Comunitat Valenciana',
    'Comunidad Valenciana',
    'C. Valenciana',
    'Valencia',
  ],
];

interface QuickCommunitiesProps {
  onSelect: (regionCode: string) => void;
}

function resolvePreferredCommunities(
  communities: Community[],
): { code: string; label: string }[] {
  const resolved: { code: string; label: string }[] = [];
  const usedCodes = new Set<string>();

  for (const aliases of PREFERRED_COMMUNITIES) {
    const normalizedAliases = aliases.map((alias) =>
      normalizeSearchText(alias),
    );
    const match = communities.find((community) => {
      const normalizedName = normalizeSearchText(community.CCAA);
      return normalizedAliases.some(
        (alias) =>
          normalizedName === alias ||
          normalizedName.startsWith(`${alias} `) ||
          normalizedName.includes(alias),
      );
    });
    if (match && !usedCodes.has(match.IDCCAA)) {
      usedCodes.add(match.IDCCAA);
      resolved.push({ code: match.IDCCAA, label: match.CCAA });
    }
  }

  return resolved;
}

export function QuickCommunities({
  onSelect,
}: QuickCommunitiesProps): JSX.Element | null {
  const [communities, setCommunities] = useState<Community[]>([]);

  useEffect(() => {
    let cancelled = false;

    loadCommunities()
      .then((data) => {
        if (!cancelled) setCommunities(data);
      })
      .catch(() => {
        if (!cancelled) setCommunities([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const quickCommunities = useMemo(
    () => resolvePreferredCommunities(communities),
    [communities],
  );

  if (quickCommunities.length === 0) return null;

  return (
    <section className="mt-5 w-full" aria-label="Comunidades frecuentes">
      <p className="text-[0.68rem] font-medium text-ink-muted">
        Accesos rápidos
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {quickCommunities.map((community) => (
          <button
            key={community.code}
            type="button"
            className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink focus-visible:outline-offset-2"
            onClick={() => onSelect(community.code)}
          >
            {community.label}
          </button>
        ))}
      </div>
    </section>
  );
}
