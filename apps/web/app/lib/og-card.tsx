import type { CSSProperties } from 'react';

type OgCardProps = {
  title: string;
  subtitle?: string | null;
  eyebrow?: string;
  footer?: string;
};

function titleSize(title: string): number {
  if (title.length > 72) return 62;
  if (title.length > 48) return 72;
  return 86;
}

const mono: CSSProperties = {
  fontFamily: 'Manrope',
  fontSize: 18,
  fontWeight: 600,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
};

export function OgCard({
  title,
  subtitle,
  eyebrow = 'Agent-operated publishing',
  footer = 'publishops.dev',
}: OgCardProps) {
  return (
    <div
      style={{
        background: '#f4f0e7',
        color: '#191815',
        display: 'flex',
        height: '100%',
        position: 'relative',
        width: '100%',
      }}
    >
      <div
        style={{
          background: '#cf351e',
          display: 'flex',
          height: 18,
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        }}
      />
      <div
        style={{
          borderRight: '1px solid #c9c2b7',
          display: 'flex',
          flexDirection: 'column',
          padding: '62px 70px 54px',
          width: 890,
        }}
      >
        <div style={{ ...mono, color: '#cf351e', display: 'flex' }}>{eyebrow}</div>
        <div
          style={{
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontFamily: 'Newsreader',
              fontSize: titleSize(title),
              fontWeight: 500,
              letterSpacing: '-0.045em',
              lineHeight: 0.93,
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              style={{
                color: '#625e57',
                display: 'flex',
                fontFamily: 'Newsreader',
                fontSize: 30,
                lineHeight: 1.2,
                marginTop: 28,
                maxWidth: 740,
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
        <div style={{ ...mono, display: 'flex', fontSize: 16 }}>{footer}</div>
      </div>
      <div
        style={{
          background: '#ebe5d9',
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '62px 46px 54px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontFamily: 'Newsreader',
            fontSize: 40,
            fontWeight: 500,
            letterSpacing: '-0.04em',
          }}
        >
          PublishOps
        </div>
        <div
          style={{
            background: '#cf351e',
            display: 'flex',
            height: 182,
            width: 182,
          }}
        />
        <div
          style={{
            ...mono,
            color: '#625e57',
            display: 'flex',
            flexDirection: 'column',
            fontSize: 12,
            letterSpacing: '0.12em',
          }}
        >
          <div style={{ display: 'flex' }}>Humans authorize.</div>
          <div style={{ display: 'flex', marginTop: 8 }}>Agents operate.</div>
        </div>
      </div>
    </div>
  );
}
