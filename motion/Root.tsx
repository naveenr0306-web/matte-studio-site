import React from 'react';
import { Composition } from 'remotion';
import { Spin3D } from './Spin3D';
export const Root: React.FC = () => (
  <>
    <Composition id="Spin3D" component={Spin3D} durationInFrames={120} fps={30} width={540} height={540} />
    <Composition id="Front" component={Spin3D} durationInFrames={1} fps={30} width={540} height={540} defaultProps={{ still: 0 }} />
  </>
);
