import React from 'react';
import { Composition } from 'remotion';
import { LineSpin } from './LineSpin';
export const Root: React.FC = () => (
  <Composition id="LineSpin" component={LineSpin} durationInFrames={96} fps={30} width={540} height={540} />
);
