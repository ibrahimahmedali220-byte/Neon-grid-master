# Project Architecture

- Cross-player matchmaking changes go through an authenticated database function because clients must not write other players' queue entries.