# Game delivery

## Purpose

Deliver a self-contained browser game that can be published as one image and played from the project's Kubernetes deployment.

## ADDED Requirements

### Requirement: Standalone browser application

The game SHALL serve the desktop browser SPA, its assets and multiplayer services from one deployment without requiring a separate frontend server, paid asset service or client installation.

#### Scenario: Start from the packaged game

- **WHEN** the published container starts and two desktop browsers open its application URL
- **THEN** both load the 3D menu and can join the same game through that deployment without a development server

### Requirement: Redistributable assets

The game SHALL package only original work or freely reusable open assets with redistribution rights. The distribution SHALL record asset sources, licences and required attribution.

#### Scenario: Review a release

- **WHEN** a release includes third-party models, textures, fonts or audio
- **THEN** each asset can be matched to a source and licence permitting bundled use, with the required notices included
- **AND** runtime loading does not depend on the asset provider's service

### Requirement: Publish the game image

The repository's GitHub Actions publishing workflow SHALL build the Ghost Protocol application image and publish it to the intended registry using owner-provided secrets. The image build SHALL run the simulation checks. Browser tests SHALL run locally rather than in the workflow. Missing credentials or a failed build SHALL prevent a successful publication.

#### Scenario: Publish from main

- **WHEN** the publish workflow runs on main with valid registry credentials and a successful build
- **THEN** it publishes the Ghost Protocol image with a revision-specific tag and the latest tag
- **AND** no unrelated project's image is updated

#### Scenario: Failing simulation check

- **WHEN** a simulation check fails during the image build
- **THEN** the workflow stops without publishing an image

#### Scenario: Credentials unavailable

- **WHEN** the workflow cannot authenticate to the registry
- **THEN** publication fails visibly without publishing an image or printing secret values

### Requirement: Kubernetes ingress

The deployment SHALL run the game in the `ghostprotocol` namespace and route `ghostprotocol.danielmigchels.nl` to the game service for both browser assets and live multiplayer traffic.

#### Scenario: Play through the ingress

- **WHEN** the manifests are applied with a reachable published image and the configured host resolves to the ingress
- **THEN** two browsers using that hostname can load the client, join the same lobby, exchange live round updates and return to the lobby
