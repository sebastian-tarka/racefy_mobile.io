import React from 'react';
import { ScrollView } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { HorizontalFade } from '../HorizontalFade';

jest.mock('../../../hooks/useTheme', () => ({
  useTheme: () => ({ colors: jest.requireActual('../../../theme/colors').lightColors }),
}));

function setup(content: number, onScroll = jest.fn()) {
  render(
    <HorizontalFade>
      <ScrollView horizontal testID="list" onScroll={onScroll} />
    </HorizontalFade>,
  );
  const list = screen.getByTestId('list');
  fireEvent(list, 'layout', { nativeEvent: { layout: { width: 300 } } });
  fireEvent(list, 'contentSizeChange', content, 40);
  const scrollTo = (x: number) => fireEvent.scroll(list, { nativeEvent: { contentOffset: { x } } });
  return { scrollTo, onScroll };
}

describe('HorizontalFade', () => {
  it('shows nothing when everything fits', () => {
    setup(300);
    expect(screen.queryByTestId('fade-left')).toBeNull();
    expect(screen.queryByTestId('fade-right')).toBeNull();
  });

  it('follows the scroll position and keeps the list handler', () => {
    const { scrollTo, onScroll } = setup(500);
    expect(screen.queryByTestId('fade-left')).toBeNull();
    expect(screen.getByTestId('fade-right')).toBeTruthy();

    scrollTo(100);
    expect(screen.getByTestId('fade-left')).toBeTruthy();
    expect(screen.getByTestId('fade-right')).toBeTruthy();

    scrollTo(200);
    expect(screen.queryByTestId('fade-right')).toBeNull();
    expect(onScroll).toHaveBeenCalledTimes(2);
  });
});
