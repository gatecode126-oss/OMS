import React from 'react';
import { Vibration } from 'react-native';
import { render, fireEvent, act } from '@testing-library/react-native';
import { HoldToPunchButton, HOLD_MS } from '../HoldToPunchButton';

describe('HoldToPunchButton', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});

  const setup = (phase: any = 'idle') => {
    const onComplete = jest.fn();
    const ui = render(<HoldToPunchButton phase={phase} kind="in" onComplete={onComplete} onHoldChange={() => {}} />);
    const button = ui.getByTestId('punch-button');
    const wait = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });
    return { ui, button, onComplete, wait };
  };

  it('completes once after a full hold', () => {
    const { button, onComplete, wait } = setup();
    fireEvent(button, 'pressIn');
    wait(HOLD_MS);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does nothing but hint on a short tap', () => {
    const { ui, button, onComplete, wait } = setup();
    fireEvent(button, 'pressIn');
    fireEvent(button, 'pressOut');
    fireEvent.press(button);
    wait(HOLD_MS * 2);
    expect(onComplete).not.toHaveBeenCalled();
    expect(ui.getByText('Hold until the circle completes')).toBeTruthy();
  });

  it('cancels on early release or slide off', () => {
    const { button, onComplete, wait } = setup();
    fireEvent(button, 'pressIn');
    wait(HOLD_MS - 1);
    fireEvent(button, 'pressOut'); // Pressable also fires this when the finger slides off
    wait(HOLD_MS);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('counts a double hold once', () => {
    const { button, onComplete, wait } = setup();
    fireEvent(button, 'pressIn');
    fireEvent(button, 'pressIn');
    wait(HOLD_MS);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('is locked while a request is in flight', () => {
    const { button, onComplete, wait } = setup('sending');
    fireEvent(button, 'pressIn');
    wait(HOLD_MS);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
