import { Client } from '@stomp/stompjs'
import type { IMessage, IStompSocket, StompSubscription } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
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

function parseActivityEvent(message: IMessage): ActivityEvent | null {
  try {
    return JSON.parse(message.body) as ActivityEvent
  } catch {
    return null
  }
}

export function subscribeToBoardActivity({
  boardId,
  onActivityEvent,
  onConnectionStatusChange,
}: BoardActivitySubscriptionOptions): () => void {
  let subscription: StompSubscription | null = null
  let intentionalDisconnect = false

  const client = new Client({
    webSocketFactory: () =>
      new SockJS(`${API_BASE_URL}/ws`) as unknown as IStompSocket,
    reconnectDelay: 5000,
    debug: () => undefined,
    onConnect: () => {
      onConnectionStatusChange?.('connected')

      subscription?.unsubscribe()
      subscription = client.subscribe(
        `/topic/boards/${boardId}/activity`,
        (message) => {
          const event = parseActivityEvent(message)

          if (event) {
            onActivityEvent(event)
          } else {
            onConnectionStatusChange?.('error')
          }
        },
      )
    },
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

  onConnectionStatusChange?.('connecting')
  client.activate()

  return () => {
    intentionalDisconnect = true
    subscription?.unsubscribe()
    void client.deactivate()
  }
}
