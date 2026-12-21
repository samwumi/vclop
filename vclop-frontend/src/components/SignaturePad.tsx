import { useRef, forwardRef, useImperativeHandle } from 'react';
import SignatureCanvas from 'react-signature-canvas';

interface SignaturePadProps {
  onEnd?: () => void;
  width?: number;
  height?: number;
}

export interface SignaturePadRef {
  clear: () => void;
  isEmpty: () => boolean;
  toDataURL: (type?: string) => string;
  fromDataURL: (dataUrl: string) => void;
}

export const SignaturePad = forwardRef<SignaturePadRef, SignaturePadProps>(
  ({ onEnd, width = 500, height = 200 }, ref) => {
    const sigPadRef = useRef<SignatureCanvas>(null);

    useImperativeHandle(ref, () => ({
      clear: () => {
        sigPadRef.current?.clear();
      },
      isEmpty: () => {
        return sigPadRef.current?.isEmpty() ?? true;
      },
      toDataURL: (type = 'image/png') => {
        return sigPadRef.current?.toDataURL(type) ?? '';
      },
      fromDataURL: (dataUrl: string) => {
        sigPadRef.current?.fromDataURL(dataUrl);
      },
    }));

    return (
      <div className="border-2 border-gray-300 rounded-lg bg-white">
        <SignatureCanvas
          ref={sigPadRef}
          penColor="black"
          canvasProps={{
            width,
            height,
            className: 'signature-canvas',
          }}
          onEnd={onEnd}
        />
      </div>
    );
  }
);

SignaturePad.displayName = 'SignaturePad';
