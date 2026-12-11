import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function ChatPage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [chats, setChats] = useState([])
  const [activeChat, setActiveChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loadingChats, setLoadingChats] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const bottomRef = useRef(null)

  const loadChat = async (chatId) => {
    setError('')
    try {
      const response = await api.get(`/chats/${chatId}/`)
      setActiveChat(response.data)
      setMessages(response.data.messages || [])
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load this conversation.')
    }
  }

  useEffect(() => {
    let mounted = true
    const loadChats = async () => {
      try {
        const response = await api.get('/chats/')
        if (!mounted) return
        setChats(response.data)
        if (response.data.length) {
          await loadChat(response.data[0].id)
        }
      } catch (err) {
        if (mounted) {
          setError(err.response?.data?.detail || 'Could not load conversations.')
        }
      } finally {
        if (mounted) setLoadingChats(false)
      }
    }
    loadChats()
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const newChat = () => {
    setActiveChat(null)
    setMessages([])
    setError('')
    setSidebarOpen(false)
  }

  const deleteChat = async (chatId) => {
    if (!window.confirm('Delete this conversation?')) return
    try {
      await api.delete(`/chats/${chatId}/`)
      const remaining = chats.filter((chat) => chat.id !== chatId)
      setChats(remaining)
      if (activeChat?.id === chatId) {
        setActiveChat(null)
        setMessages([])
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not delete the conversation.')
    }
  }

  const sendMessage = async () => {
    const content = input.trim()
    if (!content || sending) return
    setSending(true)
    setError('')

    try {
      let chat = activeChat
      if (!chat) {
        const created = await api.post('/chats/', { title: '' })
        chat = created.data
        setActiveChat(chat)
      }

      setMessages((current) => [
        ...current,
        { id: `pending-${Date.now()}`, role: 'user', content, created_at: new Date().toISOString() },
      ])
      setInput('')

      const response = await api.post(`/chats/${chat.id}/messages/`, { content })
      setMessages((current) => [
        ...current.filter((message) => !String(message.id).startsWith('pending-')),
        response.data.user_message,
        response.data.assistant_message,
      ])
      setActiveChat(response.data.chat)
      setChats((current) => {
        const withoutChat = current.filter((item) => item.id !== chat.id)
        return [response.data.chat, ...withoutChat]
      })
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.content?.[0] || 'The AI could not respond.')
      setMessages((current) => current.filter((message) => !String(message.id).startsWith('pending-')))
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  const logoutNow = async () => {
    const refresh = localStorage.getItem('refreshToken')
    try {
      if (refresh) await api.post('/auth/logout/', { refresh })
    } finally {
      logout()
      navigate('/login', { replace: true })
    }
  }

  const initials = `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}`.toUpperCase()

  return (
    <main className="chat-app">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="app-brand"><span className="brand-mark small">AI</span><span>Local Chat</span></div>
          <button className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">×</button>
        </div>
        <button className="new-chat-button" onClick={newChat}>
          <span>＋</span> New chat
        </button>
        <div className="chat-history">
          {loadingChats ? (
            <p className="history-empty">Loading conversations...</p>
          ) : chats.length === 0 ? (
            <p className="history-empty">No previous conversations</p>
          ) : chats.map((chat) => (
            <div className={`chat-row ${activeChat?.id === chat.id ? 'active' : ''}`} key={chat.id}>
              <button className="chat-title" onClick={() => { loadChat(chat.id); setSidebarOpen(false) }}>
                {chat.title}
              </button>
              <button className="delete-chat" onClick={() => deleteChat(chat.id)} aria-label={`Delete ${chat.title}`}>×</button>
            </div>
          ))}
        </div>
        <div className="sidebar-footer">
          <div className="avatar">{initials || 'U'}</div>
          <div className="user-details">
            <strong>{user?.first_name || 'User'} {user?.last_name || ''}</strong>
            <span>{user?.email}</span>
          </div>
          <button className="logout-button" onClick={logoutNow}>Logout</button>
        </div>
      </aside>
      {sidebarOpen && <button className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" />}

      <section className="conversation">
        <header className="conversation-header">
          <button className="menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">☰</button>
          <span>{activeChat?.title || 'New conversation'}</span>
        </header>

        <div className="messages">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">AI</div>
              <h1>How can I help you today?</h1>
              <p>Ask a question, explore an idea, or start a conversation.</p>
            </div>
          ) : messages.map((message) => (
            <div className={`message ${message.role}`} key={message.id}>
              <div className="message-avatar">{message.role === 'assistant' ? 'AI' : initials || 'Y'}</div>
              <div className="message-body">{message.content}</div>
            </div>
          ))}
          {sending && (
            <div className="message assistant">
              <div className="message-avatar">AI</div>
              <div className="typing"><span /><span /><span /></div>
            </div>
          )}
          {error && <div className="chat-error" role="alert">{error}</div>}
          <div ref={bottomRef} />
        </div>

        <div className="composer-wrap">
          <div className="composer">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Local Chat..."
              rows={1}
              disabled={sending}
              maxLength={10000}
            />
            <button className="send-button" onClick={sendMessage} disabled={sending || !input.trim()} aria-label="Send message">
              ↑
            </button>
          </div>
          <p className="composer-note">Responses are generated locally by Ollama.</p>
        </div>
      </section>
    </main>
  )
}
