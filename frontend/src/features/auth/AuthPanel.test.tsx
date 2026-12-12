import {
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
  loginUser,
  registerUser,
} from '../../api/auth'
import type { AuthResponse } from '../../types/auth'
import { AuthPanel } from './AuthPanel'

vi.mock('../../api/auth', () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}))

const mockedLoginUser = vi.mocked(loginUser)
const mockedRegisterUser = vi.mocked(registerUser)

const authResponse: AuthResponse = {
  token: 'auth-token',
  tokenType: 'Bearer',
  user: {
    id: 20,
    displayName: 'Portfolio Student',
    email: 'student@example.com',
    createdAt: '2026-07-21T10:00:00Z',
    updatedAt: '2026-07-21T10:00:00Z',
  },
}

beforeEach(() => {
  mockedLoginUser.mockReset()
  mockedRegisterUser.mockReset()
})

describe('AuthPanel presentation and mode switching', () => {
  it('shows Login by default with the complete Kolo brand', () => {
    render(<AuthPanel onAuthenticated={vi.fn()} />)

    const brand = screen.getByRole('button', {
      name: 'Refresh Kolo',
    })
    const signInForm = screen.getByRole('form', {
      name: 'Sign in',
    })

    expect(brand).toHaveClass(
      'kolo-brand',
      'kolo-brand-always-expanded',
    )
    expect(
      screen.getByRole('heading', {
        name: 'Welcome back',
      }),
    ).toBeVisible()
    expect(signInForm).toBeVisible()
    expect(
      within(signInForm).getByRole('textbox', {
        name: 'Email',
      }),
    ).toBeEnabled()
    expect(
      within(signInForm).getByLabelText('Password'),
    ).toHaveAttribute(
      'autocomplete',
      'current-password',
    )
    expect(
      screen.queryByRole('form', {
        name: 'Create account',
      }),
    ).not.toBeInTheDocument()
  })

  it('switches through Create one and Sign in while preserving shared fields', async () => {
    const user = userEvent.setup()

    render(<AuthPanel onAuthenticated={vi.fn()} />)

    const loginForm = screen.getByRole('form', {
      name: 'Sign in',
    })
    const loginEmail = within(loginForm).getByRole(
      'textbox',
      {
        name: 'Email',
      },
    )

    await user.type(
      loginEmail,
      'student@example.com',
    )
    await user.click(
      within(loginForm).getByRole('button', {
        name: 'Create one',
      }),
    )

    const registerForm = screen.getByRole('form', {
      name: 'Create account',
    })

    expect(registerForm).toBeVisible()
    expect(
      within(registerForm).getByRole('textbox', {
        name: 'Display name',
      }),
    ).toBeEnabled()
    expect(
      within(registerForm).getByRole('textbox', {
        name: 'Email',
      }),
    ).toHaveValue('student@example.com')
    expect(
      within(registerForm).getByLabelText('Password'),
    ).toHaveAttribute(
      'autocomplete',
      'new-password',
    )

    await user.click(
      within(registerForm).getByRole('button', {
        name: 'Sign in',
      }),
    )

    expect(
      screen.getByRole('form', {
        name: 'Sign in',
      }),
    ).toBeVisible()
    expect(
      screen.getByRole('textbox', {
        name: 'Email',
      }),
    ).toHaveValue('student@example.com')
  })
})

describe('AuthPanel validation', () => {
  it('preserves Login validation without calling the API', async () => {
    const user = userEvent.setup()

    render(<AuthPanel onAuthenticated={vi.fn()} />)

    await user.click(
      screen.getByRole('button', {
        name: 'Sign in',
      }),
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Email is required',
    )
    expect(mockedLoginUser).not.toHaveBeenCalled()
  })

  it('preserves Registration validation without calling the API', async () => {
    const user = userEvent.setup()

    render(<AuthPanel onAuthenticated={vi.fn()} />)

    await user.click(
      screen.getByRole('button', {
        name: 'Create one',
      }),
    )

    const registerForm = screen.getByRole('form', {
      name: 'Create account',
    })

    await user.click(
      within(registerForm).getByRole('button', {
        name: 'Get started',
      }),
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Display name is required',
    )
    expect(mockedRegisterUser).not.toHaveBeenCalled()
  })
})

describe('AuthPanel authentication', () => {
  it('submits trimmed Login credentials and returns the session', async () => {
    const user = userEvent.setup()
    const onAuthenticated = vi.fn()

    mockedLoginUser.mockResolvedValue(authResponse)

    render(
      <AuthPanel
        onAuthenticated={onAuthenticated}
      />,
    )

    const signInForm = screen.getByRole('form', {
      name: 'Sign in',
    })

    await user.type(
      within(signInForm).getByRole('textbox', {
        name: 'Email',
      }),
      '  student@example.com  ',
    )
    await user.type(
      within(signInForm).getByLabelText('Password'),
      '  password123  ',
    )
    await user.click(
      within(signInForm).getByRole('button', {
        name: 'Sign in',
      }),
    )

    expect(mockedLoginUser).toHaveBeenCalledWith({
      email: 'student@example.com',
      password: 'password123',
    })

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(
        authResponse,
      )
    })
  })

  it('submits trimmed Registration details and returns the session', async () => {
    const user = userEvent.setup()
    const onAuthenticated = vi.fn()

    mockedRegisterUser.mockResolvedValue(authResponse)

    render(
      <AuthPanel
        onAuthenticated={onAuthenticated}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Create one',
      }),
    )

    const registerForm = screen.getByRole('form', {
      name: 'Create account',
    })

    await user.type(
      within(registerForm).getByRole('textbox', {
        name: 'Display name',
      }),
      '  Portfolio Student  ',
    )
    await user.type(
      within(registerForm).getByRole('textbox', {
        name: 'Email',
      }),
      '  student@example.com  ',
    )
    await user.type(
      within(registerForm).getByLabelText('Password'),
      '  password123  ',
    )
    await user.click(
      within(registerForm).getByRole('button', {
        name: 'Get started',
      }),
    )

    expect(mockedRegisterUser).toHaveBeenCalledWith({
      displayName: 'Portfolio Student',
      email: 'student@example.com',
      password: 'password123',
    })

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(
        authResponse,
      )
    })
  })

  it('shows the existing backend authentication error', async () => {
    const user = userEvent.setup()

    mockedLoginUser.mockRejectedValue(
      new Error('Invalid email or password.'),
    )

    render(<AuthPanel onAuthenticated={vi.fn()} />)

    const signInForm = screen.getByRole('form', {
      name: 'Sign in',
    })

    await user.type(
      within(signInForm).getByRole('textbox', {
        name: 'Email',
      }),
      'student@example.com',
    )
    await user.type(
      within(signInForm).getByLabelText('Password'),
      'incorrect-password',
    )
    await user.click(
      within(signInForm).getByRole('button', {
        name: 'Sign in',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(
      'Invalid email or password',
    )
  })
})

describe('AuthPanel demo access integration', () => {
  it('opens the prepared demo access dialog from the neutral trigger', async () => {
    const user = userEvent.setup()

    render(
      <AuthPanel onAuthenticated={vi.fn()} />,
    )

    expect(
      screen.queryByRole('dialog', {
        name: 'Explore the Kolo demo',
      }),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'View demo access',
      }),
    )

    const dialog = screen.getByRole('dialog', {
      name: 'Explore the Kolo demo',
    })

    expect(dialog).toBeVisible()
    expect(dialog).toHaveTextContent(
      'owner@kolo.local',
    )
    expect(dialog).toHaveTextContent(
      'collaborator@kolo.local',
    )
    expect(
      screen.getByRole('button', {
        name: 'Close demo access',
      }),
    ).toHaveFocus()
  })

  it('closes the dialog and restores focus to the demo trigger', async () => {
    const user = userEvent.setup()

    render(
      <AuthPanel onAuthenticated={vi.fn()} />,
    )

    const trigger = screen.getByRole('button', {
      name: 'View demo access',
    })

    await user.click(trigger)

    await user.click(
      screen.getByRole('button', {
        name: 'Close demo access',
      }),
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Explore the Kolo demo',
        }),
      ).not.toBeInTheDocument(),
    )

    expect(trigger).toHaveFocus()
  })
})
