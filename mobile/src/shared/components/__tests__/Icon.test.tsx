import React from 'react';
import { render } from '@testing-library/react-native';
import { Icon } from '../Icon';

describe('Icon', () => {
  it('renders Ionicons-style names and unknown names', () => {
    for (const name of ['call', 'call-outline', 'nope']) {
      expect(render(<Icon name={name} />).toJSON()).toBeTruthy();
    }
  });
});
