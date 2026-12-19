/* eslint-disable react/require-default-props */
/* eslint-disable react/no-unused-prop-types */
import React, {
  PropsWithChildren, RefObject, useCallback, useEffect, useRef,
} from 'react';
import ReactDOM from 'react-dom';
import { gsap } from 'gsap';
import { GlassButton } from 'glass-design-system';
import Icon from './Icon';

type Props = PropsWithChildren<{
  closeModal?: () => void;
}>;

type ModalRefs = {
  modalRef: RefObject<HTMLDivElement | null>;
  backgroundRef: RefObject<HTMLDivElement | null>;
  closeModal?: () => void;
};

const ANIMATION_DURATION = 500;

const classes = {
  // overflow-y-auto lets tall forms (edit/create) scroll inside the overlay
  // without moving the page behind it. The GSAP opacity+y tween runs on this
  // element so the whole thing fades+slides as one unit.
  container: 'fixed inset-0 z-30 overflow-y-auto opacity-0',
  // Inner wrapper centres content and acts as the click-outside target
  inner: 'flex min-h-full items-center justify-center p-4 md:p-8',
  content: 'relative w-full max-w-7xl',
  bg: 'fixed inset-0 z-20',
};

export const closeModalFunc = ({ modalRef, backgroundRef, closeModal }: ModalRefs) => {
  if (modalRef.current) {
    gsap.to(modalRef.current, {
      opacity: 0,
      y: 32,
      duration: 0.4,
      ease: 'power3.in',
    });
  }

  if (backgroundRef.current) {
    gsap.to(backgroundRef.current, {
      background: 'oklch(0.10 0.012 258 / 0)',
      backdropFilter: 'blur(0px)',
      duration: 0.4,
    });
  }

  if (closeModal) {
    setTimeout(() => {
      closeModal();
    }, ANIMATION_DURATION);
  }
};

const entryAnimation = ({ modalRef, backgroundRef }: Omit<ModalRefs, 'closeModal'>) => {
  if (modalRef.current) {
    gsap.to(modalRef.current, {
      opacity: 1,
      y: 0,
      duration: 0.7,
      ease: 'power3.out',
    });
  }

  if (backgroundRef.current) {
    gsap.to(backgroundRef.current, {
      background: 'oklch(0.10 0.012 258 / 0.55)',
      backdropFilter: 'blur(14px)',
      duration: 0.6,
      ease: 'power2.out',
    });
  }
};

const Modal: React.FC<Props> = ({ closeModal, children }) => {
  const backgroundRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeModalCallback = useCallback(() => {
    closeModalFunc({ modalRef, backgroundRef, closeModal });
  }, [closeModal]);

  useEffect(() => {
    document.body.classList.add('dialog-open');
    entryAnimation({ modalRef, backgroundRef });
    return () => { document.body.classList.remove('dialog-open'); };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // If the event originated inside a CodeMirror editor, let CM handle it
        // (blur/focus-next) — don't close the dialog on the first Escape.
        const target = e.target as Element | null;
        if (target?.closest('.cm-editor')) return;
        closeModalCallback();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeModalCallback]);

  return ReactDOM.createPortal(
    <>
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        className={classes.container}
        style={{ transform: 'translateY(40px)' }}
      >
        {/* Click-outside target — stopPropagation on the card prevents bubbling */}
        <div className={classes.inner} onClick={closeModalCallback}>
          <div className={classes.content} onClick={(event) => event.stopPropagation()}>
            <GlassButton
              size="sm"
              className="absolute right-4 top-4 z-40"
              onClick={closeModalCallback}
              aria-label="Close modal"
            >
              <Icon name="cancel" style={{ fontSize: '0.8em' }} />
              Close
            </GlassButton>
            {children}
          </div>
        </div>
      </div>
      <div
        ref={backgroundRef}
        className={classes.bg}
        style={{ background: 'oklch(0.10 0.012 258 / 0)', backdropFilter: 'blur(0px)' }}
      />
    </>,
    document.body,
  );
};

export default Modal;
