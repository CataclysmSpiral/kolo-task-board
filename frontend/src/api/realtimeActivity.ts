import { Client } from '@stomp/stompjs'
import type { IMessage, IStompSocket, StompSubscription } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { getStoredAuthSession } from './authenticatedFetch'
import { API_BASE_URL } from './config'
import type { ActivityEvent } from '../types/activity'

export type ActivityConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error'

type BoardActivitySubscriptionOptions = {
  boardId: number
  onActivityEvent: (event: ActivityEvent) => void
  onConnectionStatusChange?: (status: ActivityConnectionStatus) => void
}

type GlobalActivitySubscriptionOptions = {
  onActivityEvent: (event: ActivityEvent) => void
  onConnectionStatusChange?: (status: ActivityConnectionStatus) => void
}

function parseActivityEvent(message: IMessage): ActivityEvent | null {
  try {
    return JSON.parse(message.body) as ActivityEvent
  } catch {
    return null
  }
}

function createActivityClient(
  onConnectionStatusChange?: (status: ActivityConnectionStatus) => void,
): {
  client: Client
  markIntentionalDisconnect: () => void
} {
  let intentionalDisconnect = false
  const authSession = getStoredAuthSession()

  if (!authSession) {
    throw new Error(
      'An authenticated session is required for real-time updates.',
    )
  }

  const client = new Client({
    connectHeaders: {
      Authorization: `${authSession.tokenType} ${authSession.token}`,
    },
    webSocketFactory: () =>
      new SockJS(`${API_BASE_URL}/ws`) as unknown as IStompSocket,
    reconnectDelay: 5000,
    debug: () => undefined,
    onDisconnect: () => {
      onConnectionStatusChange?.('disconnected')
    },
    onStompError: () => {
      onConnectionStatusChange?.('error')
    },
    onWebSocketError: () => {
      onConnectionStatusChange?.('error')
    },
    onWebSocketClose: () => {
      onConnectionStatusChange?.(
        intentionalDisconnect ? 'disconnected' : 'connecting',
      )
    },
  })

  return {
    client,
    markIntentionalDisconnect: () => {
      intentionalDisconnect = true
    },
  }
}

export function subscribeToBoardActivity({
  boardId,
  onActivityEvent,
  onConnectionStatusChange,
}: BoardActivitySubscriptionOptions): () => void {
  let subscription: StompSubscription | null = null

  const { client, markIntentionalDisconnect } = createActivityClient(
    onConnectionStatusChange,
  )

  client.onConnect = () => {
    onConnectionStatusChange?.('connected')

    subscription?.unsubscribe()
    subscription = client.subscribe(
      `/user/queue/boards/${boardId}/activity`,
      (message) => {
        const event = parseActivityEvent(message)

        if (event) {
          onActivityEvent(event)
        } else {
          onConnectionStatusChange?.('error')
        }
      },
    )
  }

  onConnectionStatusChange?.('connecting')
  client.activate()

  return () => {
    markIntentionalDisconnect()
    subscription?.unsubscribe()
    void client.deactivate()
  }
}

export function subscribeToGlobalActivity({
  onActivityEvent,
  onConnectionStatusChange,
}: GlobalActivitySubscriptionOptions): () => void {
  let subscription: StompSubscription | null = null

  const { client, markIntentionalDisconnect } = createActivityClient(
    onConnectionStatusChange,
  )

  client.onConnect = () => {
    onConnectionStatusChange?.('connected')

    subscription?.unsubscribe()
    subscription = client.subscribe('/user/queue/activity', (message) => {
      const event = parseActivityEvent(message)

      if (event) {
        onActivityEvent(event)
      } else {
        onConnectionStatusChange?.('error')
      }
    })
  }

  onConnectionStatusChange?.('connecting')
  client.activate()

  return () => {
    markIntentionalDisconnect()
    subscription?.unsubscribe()
    void client.deactivate()
  }
}
