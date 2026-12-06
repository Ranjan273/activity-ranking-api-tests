@regression @rankings
Feature: 7-day activity rankings for a city
  As a user
  I want a ranked list of activities for the next 7 days
  So that I can plan what to do based on weather

  Background:
    Given the Activity Ranking API is available

  @smoke @contract
  Scenario: Valid city returns 7 days with 4 activities per day
    When I request rankings for city "Chamonix"
    Then the response status should be 200
    And the response city should be "Chamonix"
    And the forecast should contain exactly 7 days
    And the dates should be consecutive with no gaps and no past dates
    And each day should contain exactly 4 activities
    And each day should contain activities "Skiing", "Surfing", "Outdoor Sightseeing", "Indoor Sightseeing"

  @smoke @contract
  Scenario: Every activity entry has date, name, suitability and reasoning
    When I request rankings for city "Hyderabad"
    Then the response status should be 200
    And every activity should have a non-empty "activity"
    And every activity should have a suitability score between 0 and 100
    And every activity should have a suitability label in "Excellent,Good,Fair,Poor"
    And every activity should have non-empty reasoning mentioning weather
    And every activity date should match its day date

  @regression
  Scenario: Activities are ranked best-first within each day
    When I request rankings for city "Chamonix"
    Then the response status should be 200
    And activities within each day should be sorted by suitability descending

  @regression
  Scenario Outline: City name with spaces and special characters is handled
    When I request rankings for city "<city>"
    Then the response status should be 200
    And the forecast should contain exactly 7 days

    Examples:
      | city          |
      | New York      |
      | São Paulo     |
      | St. Moritz    |

  @regression
  Scenario: Rankings by coordinates work when city is ambiguous
    When I request rankings for latitude 45.9237 and longitude 6.8694 with city "Chamonix"
    Then the response status should be 200
    And the response latitude should be 45.9237
    And the forecast should contain exactly 7 days

  @regression
  Scenario: Repeated request for same city is stable in structure
    When I request rankings for city "Hyderabad"
    And I request rankings for city "Hyderabad" again
    Then both responses should have the same 7 dates and same 4 activities per day
