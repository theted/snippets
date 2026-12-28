import { GlassPanel, GlassButton } from 'glass-design-system';
import Icon, { type IconName } from '../../components/Icon';
import type { SnippetLayout } from '../../config';
import { LAYOUT_OPTIONS } from './snippetLayoutUtils';

type Props = {
  layout: SnippetLayout;
  onChange: (layout: SnippetLayout) => void;
};

const layoutIcons: Record<SnippetLayout, IconName> = {
  auto: 'layout-auto',
  spotlight: 'layout-spotlight',
  cascade: 'layout-cascade',
  grid: 'layout-grid',
  masonry: 'layout-masonry',
  stream: 'layout-stream',
};

const SnippetLayoutToggle = ({ layout, onChange }: Props) => (
  <div className="layout-toggle">
    <GlassPanel
      radius="card"
      padding="none"
      intensity="subtle"
      className="inline-flex items-center gap-1 p-1"
    >
      {LAYOUT_OPTIONS.map((option) => (
        <GlassButton
          key={option}
          size="xs"
          className="whitespace-nowrap"
          pressed={layout === option}
          onClick={() => onChange(option)}
          title={option}
          aria-label={option}
        >
          <Icon name={layoutIcons[option]} />
        </GlassButton>
      ))}
    </GlassPanel>
  </div>
);

export default SnippetLayoutToggle;
