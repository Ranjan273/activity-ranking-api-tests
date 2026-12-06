@regression @city-search
Feature: City search and disambiguation
  As a user
  I want to enter a city or town name, including a partial name
  So that I can pick the correct place before seeing rankings

  Background:
    Given the Activity Ranking API is available

  @smoke @contract
  Scenario: Exact city name returns a match
    When I search for cities matching "Hyderabad"
    Then the response status should be 200
    And the response should contain at least 1 city match
    And every match should have "city", "country", "latitude" and "longitude"
    And the first match city should contain "Hyderabad"

  @regression
  Scenario: Partial city name returns a list of possible matches
    When I search for cities matching "Hyder"
    Then the response status should be 200
    And the response should contain at least 1 city match
    And every match city should contain "Hyder" ignoring case

  @regression
  Scenario Outline: Ambiguous names return multiple candidates for disambiguation
    When I search for cities matching "<partial>"
    Then the response status should be 200
    And the response should contain at least 2 city matches
    And the matches should be distinguishable by country or region

    Examples:
      | partial |
      | Paris   |
      | London  |
      | San     |

  @regression
  Scenario: Unknown city returns an empty list, not an error
    When I search for cities matching "ZzzqqqNoSuchCity"
    Then the response status should be 200
    And the response should contain 0 city matches

  @contract @validation
  Scenario Outline: Invalid search input is rejected with a clear error
    When I search for cities matching "<query>"
    Then the response status should be 400
    And the error code should be "VALIDATION_ERROR"

    Examples:
      | query |
      |       |
      | a     |

  @regression
  Scenario: Search is case-insensitive and trims whitespace
    When I search for cities matching "  hyderabad  "
    Then the response status should be 200
    And the first match city should contain "Hyderabad"
