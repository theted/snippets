import { GlassPanel, GlassButton } from 'glass-design-system';
import type { SnippetId } from '../../types';
import Icon from '../../components/Icon';

type Props = {
  linkCopied: boolean;
  prevId: SnippetId | null;
  nextId: SnippetId | null;
  onBack: () => void;
  onCopyLink: () => void;
  onNavigatePrev: () => void;
  onNavigateNext: () => void;
};

const SnippetPageToolbar = ({
  linkCopied,
  prevId,
  nextId,
  onBack,
  onCopyLink,
  onNavigatePrev,
  onNavigateNext,
}: Props) => (
  <GlassPanel
    radius="panel"
    padding="none"
    intensity="subtle"
    className="sticky top-4 z-10 flex items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-3"
  >
    <div className="relative z-10 flex items-center gap-2">
      <GlassButton size="sm" className="whitespace-nowrap" onClick={onBack}>
        <Icon name="home" style={{ fontSize: '0.85em' }} />
        <span className="hidden sm:inline">Back to archive</span>
      </GlassButton>
      <GlassButton
        size="sm"
        className="whitespace-nowrap"
        onClick={onCopyLink}
        title="Copy permalink"
      >
        <Icon name="link" style={{ fontSize: '0.85em' }} />
        <span className="hidden sm:inline">{linkCopied ? 'Copied!' : 'Link'}</span>
      </GlassButton>
    </div>

    <div className="relative z-10 flex items-center gap-2">
      <GlassButton
        size="sm"
        className="whitespace-nowrap"
        disabled={prevId === null}
        onClick={onNavigatePrev}
        title="Previous snippet (←)"
      >
        ← <span className="hidden sm:inline">Older</span>
      </GlassButton>
      <GlassButton
        size="sm"
        className="whitespace-nowrap"
        disabled={nextId === null}
        onClick={onNavigateNext}
        title="Next snippet (→)"
      >
        <span className="hidden sm:inline">Newer</span> →
      </GlassButton>
    </div>
  </GlassPanel>
);

export default SnippetPageToolbar;
