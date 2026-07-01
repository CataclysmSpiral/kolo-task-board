# Research Plan

## Project

Real-Time Collaborative Task Board

## Research Topic

Real-time synchronization strategies in collaborative web applications.

## Initial Research Question

How does WebSocket-based synchronization compare with HTTP polling for keeping a collaborative task board updated across multiple users?

## Motivation

Collaborative applications need to keep multiple users synchronized.

A task board is a good practical case because multiple users may create, edit, or move tasks at the same time.

## Planned Comparison

This project will compare two update strategies:

1. HTTP polling
2. WebSocket-based updates

## Evaluation Criteria

The comparison will consider:

- Update delay
- Number of network requests
- Backend workload
- User experience
- Implementation complexity

## Expected Outcome

The expectation is that WebSockets will provide faster updates and fewer unnecessary requests than polling, especially when multiple users are connected.

However, polling may be simpler to implement and debug.

## Research Methodology

The project will use an experimental comparison.

Both approaches will be implemented or simulated, tested under controlled conditions, and compared using measured observations.
