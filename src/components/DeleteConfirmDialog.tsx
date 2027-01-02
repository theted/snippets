import { GlassButton, GlassDialog } from 'glass-design-system';
import Icon from './Icon';

type Props = {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Glass has no way to ask for this role: it has screen readers read the warning out, not only the title. */
const asAlert = (button: HTMLElement | null) => {
  button?.closest('dialog')?.setAttribute('role', 'alertdialog');
};

const DeleteConfirmDialog = ({ open, onConfirm, onCancel }: Props) => (
  <GlassDialog
    open={open}
    onClose={onCancel}
    size="sm"
    title="Delete this snippet?"
    description="This cannot be undone. The snippet is removed from the archive for good."
    footer={(
      <>
        <GlassButton ref={asAlert} variant="ghost" onClick={onCancel} data-autofocus>Cancel</GlassButton>
        <GlassButton variant="danger" onClick={onConfirm}>
          <Icon name="trash" />
          Delete
        </GlassButton>
      </>
    )}
  />
);

export default DeleteConfirmDialog;
